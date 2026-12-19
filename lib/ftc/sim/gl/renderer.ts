/**
 * Hand-written WebGL renderer for the practice arena: WebGL2 first, then WebGL1 (with ANGLE_instanced_arrays).
 * Lighting: key + fill lights, hemisphere ambient, PCF shadow map from the key light, fog, ACES-style tone map, vignette.
 * `GLArena.create` returns null when WebGL is missing or a shader fails, so the caller can fall back to the canvas renderer.
 */
import { APRILTAG_IDS, IN, TILE_IN, type Arena } from "../arena.ts";
import type { Camera, V3 } from "../render3d.ts";
import type { DriveKind, Pose } from "../robot.ts";
import type { RobotModel } from "../robot-model.ts";
import { sceneSprites } from "../scene.ts";
import { fitShadowCamera, frustumPlanes, lookAt, mul, perspective, sphereVisible, type M4 } from "./math.ts";
import { MeshBuilder, STRIDE, splitTriangles } from "./mesh.ts";
import { ATTR, MAIN_FS, MAIN_VS, SHADOW_FS, SHADOW_VS } from "./shaders.ts";
import { foamTexture, tagGrid } from "./textures.ts";
import { buildHives, buildModel, buildRobot, buildStatic, type RobotAnim, type StaticWorld } from "./world.ts";

type GL = WebGLRenderingContext | WebGL2RenderingContext;
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type Inst = { drawArraysInstanced(mode: number, first: number, count: number, n: number): void; vertexAttribDivisor(i: number, d: number): void };

export type Hud = { phase: string; clock: string; points: number; label: string };
export type Particle = { p: V3; v: V3; age: number; life: number };
export type Frame = {
  cam: Camera; zoom: number; arena: Arena; pose: Pose; drive: DriveKind; alliance: "red" | "blue"; intakeOn: boolean;
  model?: RobotModel | null; anim: RobotAnim; particles: Particle[]; hud?: Hud;
};

const KEY = norm([0.42, -0.5, 0.76]);
const FILL = norm([-0.6, 0.55, 0.35]);
const FOG: V3 = [0.055, 0.03, 0.075];
function norm(v: V3): V3 { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

export class GLArena {
  readonly webgl2: boolean;
  private gl: GL;
  private inst: Inst;
  private main: Prog; private mainI: Prog; private shadow: Prog; private shadowI: Prog;
  private world: StaticWorld;
  private vbStatic: WebGLBuffer; private vbDyn: WebGLBuffer; private vbGlass: WebGLBuffer;
  private vbSphere: WebGLBuffer; private sphereCount: number; private vbPerson: WebGLBuffer; private personCount: number;
  private vbInst: WebGLBuffer;
  private tex: Record<"foam" | "atlas" | "board" | "banner" | "bumper", WebGLTexture>;
  private shadowFb: WebGLFramebuffer; private shadowTex: WebGLTexture; private shadowSize: number;
  private lightVp: M4;
  private glassTris: { c: V3; at: number }[];
  private boardKey = "";
  private boardCanvas: HTMLCanvasElement;
  private bannerCanvas: HTMLCanvasElement;
  private lost = false;

  static create(canvas: HTMLCanvasElement, opts: { lowPower?: boolean } = {}): GLArena | null {
    const attrs: WebGLContextAttributes = { antialias: true, alpha: false, depth: true, stencil: false, premultipliedAlpha: false, powerPreference: opts.lowPower ? "low-power" : "high-performance" };
    let gl: GL | null = null;
    let webgl2 = false;
    try {
      gl = canvas.getContext("webgl2", attrs) as WebGL2RenderingContext | null;
      webgl2 = !!gl;
      if (!gl) gl = (canvas.getContext("webgl", attrs) ?? canvas.getContext("experimental-webgl", attrs)) as WebGLRenderingContext | null;
    } catch { gl = null; }
    if (!gl) return null;
    let inst: Inst | null = null;
    if (webgl2) {
      const g2 = gl as WebGL2RenderingContext;
      inst = { drawArraysInstanced: (m, f, c, n) => g2.drawArraysInstanced(m, f, c, n), vertexAttribDivisor: (i, d) => g2.vertexAttribDivisor(i, d) };
    } else {
      const ext = gl.getExtension("ANGLE_instanced_arrays");
      if (!ext) return null;
      inst = { drawArraysInstanced: (m, f, c, n) => ext.drawArraysInstancedANGLE(m, f, c, n), vertexAttribDivisor: (i, d) => ext.vertexAttribDivisorANGLE(i, d) };
    }
    try { return new GLArena(gl, webgl2, inst, !!opts.lowPower); } catch { return null; }
  }

  private constructor(gl: GL, webgl2: boolean, inst: Inst, lowPower: boolean) {
    this.gl = gl; this.webgl2 = webgl2; this.inst = inst;
    const pcf = !lowPower;
    this.main = this.program(MAIN_VS(false), MAIN_FS(pcf));
    this.mainI = this.program(MAIN_VS(true), MAIN_FS(pcf));
    this.shadow = this.program(SHADOW_VS(false), SHADOW_FS);
    this.shadowI = this.program(SHADOW_VS(true), SHADOW_FS);
    this.world = buildStatic();
    this.vbStatic = this.buffer(this.world.opaque, gl.STATIC_DRAW);
    this.vbDyn = this.buffer(new Float32Array(0), gl.DYNAMIC_DRAW);
    this.vbGlass = this.buffer(new Float32Array(0), gl.DYNAMIC_DRAW);
    this.vbInst = this.buffer(new Float32Array(0), gl.DYNAMIC_DRAW);
    const sphere = new MeshBuilder();
    sphere.sphere([0, 0, 0], 1, 16, [255, 255, 255], [1, 0.9, 0, 0]);
    this.vbSphere = this.buffer(sphere.toArray(), gl.STATIC_DRAW); this.sphereCount = sphere.count;
    this.vbPerson = this.buffer(this.world.person, gl.STATIC_DRAW); this.personCount = this.world.person.length / STRIDE;
    this.glassTris = splitTriangles(this.world.transparent);
    this.shadowSize = lowPower ? 1024 : 2048;
    const sh = this.makeShadow(this.shadowSize);
    this.shadowFb = sh.fb; this.shadowTex = sh.tex;
    this.lightVp = fitShadowCamera(KEY, this.world.shadowPoints, 0.08).vp;
    this.boardCanvas = document.createElement("canvas"); this.boardCanvas.width = 512; this.boardCanvas.height = 256;
    this.bannerCanvas = document.createElement("canvas"); this.bannerCanvas.width = 1024; this.bannerCanvas.height = 256;
    const foam = foamTexture(128, 24);
    this.tex = {
      foam: this.texture(128, 128, foam, true),
      atlas: this.canvasTexture(atlasCanvas(), false),
      board: this.canvasTexture(this.boardCanvas, false),
      banner: this.canvasTexture(drawBanner(this.bannerCanvas, null), true),
      bumper: this.canvasTexture(bumperCanvas(), false),
    };
    const img = new Image();
    img.decoding = "async";
    img.onload = () => { if (!this.lost) this.updateCanvasTexture(this.tex.banner, drawBanner(this.bannerCanvas, img), true); };
    img.src = "/switch.webp";
    gl.canvas.addEventListener("webglcontextlost", () => { this.lost = true; });
  }

  get contextLost() { return this.lost || this.gl.isContextLost(); }

  /* ---------- setup helpers ---------- */

  private buffer(data: Float32Array, usage: number): WebGLBuffer {
    const gl = this.gl, b = gl.createBuffer();
    if (!b) throw new Error("buffer");
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    return b;
  }

  private program(vs: string, fs: string): Prog {
    const gl = this.gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) throw new Error("shader");
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "compile");
      return s;
    };
    const p = gl.createProgram();
    if (!p) throw new Error("program");
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, ATTR.pos, "a_pos"); gl.bindAttribLocation(p, ATTR.nrm, "a_nrm"); gl.bindAttribLocation(p, ATTR.col, "a_col");
    gl.bindAttribLocation(p, ATTR.uv, "a_uv"); gl.bindAttribLocation(p, ATTR.mat, "a_mat"); gl.bindAttribLocation(p, ATTR.off, "i_off"); gl.bindAttribLocation(p, ATTR.icol, "i_col");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
    const u: Prog["u"] = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); if (info) u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }

  private texture(w: number, h: number, data: Uint8Array, repeat: boolean): WebGLTexture {
    const gl = this.gl, t = gl.createTexture();
    if (!t) throw new Error("texture");
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    this.params(repeat);
    return t;
  }

  private canvasTexture(c: HTMLCanvasElement, repeat: boolean): WebGLTexture {
    const t = this.gl.createTexture();
    if (!t) throw new Error("texture");
    this.updateCanvasTexture(t, c, repeat);
    return t;
  }

  private updateCanvasTexture(t: WebGLTexture, c: HTMLCanvasElement, repeat: boolean) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    this.params(repeat);
  }

  private params(repeat: boolean) {
    const gl = this.gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }

  private makeShadow(size: number) {
    const gl = this.gl;
    const tex = gl.createTexture(), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer();
    if (!tex || !fb || !rb) throw new Error("shadow");
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, size, size);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) throw new Error("shadow fb");
    return { tex, fb };
  }

  /* ---------- drawing ---------- */

  private bindMesh(buf: WebGLBuffer, full: boolean) {
    const gl = this.gl, s = STRIDE * 4;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(ATTR.pos);
    gl.vertexAttribPointer(ATTR.pos, 3, gl.FLOAT, false, s, 0);
    const rest: [number, number, number][] = [[ATTR.nrm, 3, 12], [ATTR.col, 4, 24], [ATTR.uv, 2, 40], [ATTR.mat, 4, 48]];
    for (const [i, n, o] of rest) {
      if (full) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, s, o); } else gl.disableVertexAttribArray(i);
    }
  }

  private bindInstances(data: Float32Array, color: boolean) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbInst);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(ATTR.off);
    gl.vertexAttribPointer(ATTR.off, 4, gl.FLOAT, false, 32, 0);
    this.inst.vertexAttribDivisor(ATTR.off, 1);
    if (color) {
      gl.enableVertexAttribArray(ATTR.icol);
      gl.vertexAttribPointer(ATTR.icol, 4, gl.FLOAT, false, 32, 16);
      this.inst.vertexAttribDivisor(ATTR.icol, 1);
    }
  }

  private unbindInstances() {
    const gl = this.gl;
    this.inst.vertexAttribDivisor(ATTR.off, 0); this.inst.vertexAttribDivisor(ATTR.icol, 0);
    gl.disableVertexAttribArray(ATTR.off); gl.disableVertexAttribArray(ATTR.icol);
  }

  private setMain(p: Prog, vp: M4, eye: V3, w: number, h: number) {
    const gl = this.gl, u = p.u;
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(u.u_vp ?? null, false, vp);
    gl.uniformMatrix4fv(u.u_light ?? null, false, this.lightVp);
    gl.uniform3fv(u.u_eye ?? null, eye);
    gl.uniform3fv(u.u_key ?? null, KEY); gl.uniform3fv(u.u_keyCol ?? null, [2.3, 2.15, 2.0]);
    gl.uniform3fv(u.u_fill ?? null, FILL); gl.uniform3fv(u.u_fillCol ?? null, [0.32, 0.36, 0.55]);
    gl.uniform3fv(u.u_sky ?? null, [0.36, 0.34, 0.46]); gl.uniform3fv(u.u_ground ?? null, [0.1, 0.07, 0.12]);
    gl.uniform3fv(u.u_fog ?? null, FOG); gl.uniform1f(u.u_fogD ?? null, 0.055);
    gl.uniform2f(u.u_res ?? null, w, h); gl.uniform1f(u.u_vig ?? null, 0.55);
    gl.uniform1f(u.u_shadowSize ?? null, this.shadowSize); gl.uniform1f(u.u_shadowOn ?? null, 1);
    gl.uniform1f(u.u_tile ?? null, TILE_IN * IN);
    const units: [string, WebGLTexture][] = [["u_shadow", this.shadowTex], ["u_foam", this.tex.foam], ["u_atlas", this.tex.atlas], ["u_board", this.tex.board], ["u_banner", this.tex.banner], ["u_bumper", this.tex.bumper]];
    units.forEach(([name, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name] ?? null, i); });
  }

  private updateBoard(hud?: Hud) {
    const key = hud ? `${hud.phase}|${hud.clock}|${hud.points}|${hud.label}` : "-";
    if (key === this.boardKey) return;
    this.boardKey = key;
    drawBoard(this.boardCanvas, hud);
    this.updateCanvasTexture(this.tex.board, this.boardCanvas, false);
  }

  /** Draws one frame into a drawing buffer of w × h device pixels. Returns the number of draw calls. */
  render(f: Frame, w: number, h: number): number {
    const gl = this.gl;
    if (this.contextLost) return 0;
    let calls = 0;
    this.updateBoard(f.hud);

    // Moving geometry.
    const dyn = new MeshBuilder(), glass = new MeshBuilder();
    buildHives(f.arena, dyn, glass);
    if (f.model) buildModel(dyn, f.model, f.pose);
    else buildRobot(dyn, f.pose, f.drive, f.alliance, f.intakeOn, f.anim);
    const dynData = dyn.toArray();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbDyn);
    gl.bufferData(gl.ARRAY_BUFFER, dynData, gl.DYNAMIC_DRAW);
    const dynCount = dyn.count;

    // Balls (instanced spheres).
    const { sprites } = sceneSprites(f.arena, f.pose, f.model);
    const balls = new Float32Array(sprites.length * 8);
    sprites.forEach((s, i) => balls.set([s.p[0], s.p[1], s.p[2], s.r, s.color[0] / 255, s.color[1] / 255, s.color[2] / 255, 1], i * 8));

    // Shadow pass.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFb);
    gl.viewport(0, 0, this.shadowSize, this.shadowSize);
    gl.clearColor(1, 1, 1, 1);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.shadow.p);
    gl.uniformMatrix4fv(this.shadow.u.u_light ?? null, false, this.lightVp);
    this.bindMesh(this.vbStatic, false);
    for (const c of this.world.chunks) if (c.shadow) { gl.drawArrays(gl.TRIANGLES, c.first, c.count); calls++; }
    this.bindMesh(this.vbDyn, false);
    gl.drawArrays(gl.TRIANGLES, 0, dynCount); calls++;
    if (sprites.length) {
      gl.useProgram(this.shadowI.p);
      gl.uniformMatrix4fv(this.shadowI.u.u_light ?? null, false, this.lightVp);
      this.bindMesh(this.vbSphere, false);
      this.bindInstances(balls, false);
      this.inst.drawArraysInstanced(gl.TRIANGLES, 0, this.sphereCount, sprites.length); calls++;
      this.unbindInstances();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    // Main pass.
    gl.viewport(0, 0, w, h);
    gl.clearColor(FOG[0], FOG[1], FOG[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const fov = 2 * Math.atan(Math.tan(f.cam.fov / 2) / f.zoom);
    const proj = perspective(fov, w / h, 0.05, 40);
    const view = lookAt(f.cam.eye, f.cam.target, f.cam.up ?? [0, 0, 1]);
    const vp = mul(proj, view);
    const planes = frustumPlanes(vp);
    this.setMain(this.main, vp, f.cam.eye, w, h);
    this.bindMesh(this.vbStatic, true);
    for (const c of this.world.chunks) if (sphereVisible(planes, c.c, c.r)) { gl.drawArrays(gl.TRIANGLES, c.first, c.count); calls++; }
    this.bindMesh(this.vbDyn, true);
    gl.drawArrays(gl.TRIANGLES, 0, dynCount); calls++;

    this.setMain(this.mainI, vp, f.cam.eye, w, h);
    const visible = sprites.filter((s) => sphereVisible(planes, s.p, s.r));
    if (visible.length) {
      const vb = new Float32Array(visible.length * 8);
      visible.forEach((s, i) => vb.set([s.p[0], s.p[1], s.p[2], s.r, s.color[0] / 255, s.color[1] / 255, s.color[2] / 255, 1], i * 8));
      this.bindMesh(this.vbSphere, true);
      this.bindInstances(vb, true);
      this.inst.drawArraysInstanced(gl.TRIANGLES, 0, this.sphereCount, visible.length); calls++;
    }
    this.bindMesh(this.vbPerson, true);
    for (const cr of this.world.crowd) {
      if (!sphereVisible(planes, cr.c, cr.r)) continue;
      this.bindInstances(cr.inst, true);
      this.inst.drawArraysInstanced(gl.TRIANGLES, 0, this.personCount, cr.inst.length / 8); calls++;
    }
    this.unbindInstances();

    // Transparent: perimeter panels, CELLS, then the launch puff, back to front, without depth writes.
    const eye = f.cam.eye;
    const tris = this.glassTris.map((t) => ({ d: dist2(t.c, eye), src: this.world.transparent, at: t.at }));
    const g = glass.toArray();
    for (const t of splitTriangles(g)) tris.push({ d: dist2(t.c, eye), src: g, at: t.at });
    tris.sort((a, b) => b.d - a.d);
    const sorted = new Float32Array(tris.length * STRIDE * 3);
    tris.forEach((t, i) => sorted.set(t.src.subarray(t.at, t.at + STRIDE * 3), i * STRIDE * 3));
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    this.setMain(this.main, vp, eye, w, h);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbGlass);
    gl.bufferData(gl.ARRAY_BUFFER, sorted, gl.DYNAMIC_DRAW);
    this.bindMesh(this.vbGlass, true);
    gl.drawArrays(gl.TRIANGLES, 0, tris.length * 3); calls++;
    if (f.particles.length) {
      const pb = new Float32Array(f.particles.length * 8);
      f.particles.forEach((p, i) => {
        const k = p.age / p.life;
        pb.set([p.p[0], p.p[1], p.p[2], 0.012 + k * 0.05, 0.95, 0.92, 0.98, 0.5 * (1 - k)], i * 8);
      });
      this.setMain(this.mainI, vp, eye, w, h);
      this.bindMesh(this.vbSphere, true);
      this.bindInstances(pb, true);
      this.inst.drawArraysInstanced(gl.TRIANGLES, 0, this.sphereCount, f.particles.length); calls++;
      this.unbindInstances();
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
    return calls;
  }

  dispose() {
    const lose = this.gl.getExtension("WEBGL_lose_context");
    lose?.loseContext();
  }
}

const dist2 = (a: V3, b: V3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/* ---------- canvas textures (text and the Switch art) ---------- */

const FONT = "'IBM Plex Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, monospace";

function atlasCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const x = c.getContext("2d");
  if (!x) return c;
  x.fillStyle = "#f2f2f4"; x.fillRect(0, 0, 512, 512);
  APRILTAG_IDS.forEach((id, i) => {
    const ox = (i % 4) * 128, oy = Math.floor(i / 4) * 128, g = tagGrid(id), s = 8.4;
    for (let yy = 0; yy < 10; yy++) for (let xx = 0; xx < 10; xx++) {
      x.fillStyle = g[yy * 10 + xx] ? "#f2f2f4" : "#111114";
      x.fillRect(ox + 22 + xx * s, oy + 4 + yy * s, s + 0.5, s + 0.5);
    }
    x.fillStyle = "#111114"; x.textAlign = "center";
    x.font = `700 15px ${MONO}`; x.fillText(`ID ${id}`, ox + 64, oy + 106);
    x.font = `500 10px ${FONT}`; x.fillText("illustrative", ox + 64, oy + 120);
  });
  return c;
}

function bumperCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const x = c.getContext("2d");
  if (!x) return c;
  x.clearRect(0, 0, 512, 128);
  x.fillStyle = "rgba(255,255,255,0.96)"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = `800 46px ${FONT}`;
  for (const y of [32, 96]) x.fillText("ROPROS", 256, y + 2);
  return c;
}

function drawBanner(c: HTMLCanvasElement, img: HTMLImageElement | null): HTMLCanvasElement {
  const x = c.getContext("2d");
  if (!x) return c;
  const g = x.createLinearGradient(0, 0, 1024, 256);
  g.addColorStop(0, "#1b1b21"); g.addColorStop(1, "#0f0f12");
  x.fillStyle = g; x.fillRect(0, 0, 1024, 256);
  x.fillStyle = "#a78bfa"; x.fillRect(0, 244, 1024, 12);
  if (img && img.naturalWidth > 0) {
    const h = 220, w = (img.naturalWidth / img.naturalHeight) * h;
    x.drawImage(img, 40, 18, w, h);
  }
  const tg = x.createLinearGradient(300, 0, 760, 0);
  tg.addColorStop(0, "#d993ff"); tg.addColorStop(1, "#a43ade");
  x.fillStyle = tg; x.textBaseline = "middle";
  x.font = `700 120px ${FONT}`; x.fillText("ropros", 300, 112);
  x.fillStyle = "#f4f4f6"; x.font = `500 34px ${FONT}`; x.fillText("practice arena", 306, 196);
  return c;
}

function drawBoard(c: HTMLCanvasElement, hud?: Hud) {
  const x = c.getContext("2d");
  if (!x) return;
  x.fillStyle = "#0d0714"; x.fillRect(0, 0, 512, 256);
  x.fillStyle = "#1b1b21"; x.fillRect(0, 0, 512, 52);
  x.fillStyle = "#d993ff"; x.textBaseline = "middle"; x.textAlign = "left";
  x.font = `700 30px ${FONT}`; x.fillText("ropros", 20, 27);
  x.fillStyle = "#f4f4f6"; x.textAlign = "right"; x.font = `500 20px ${FONT}`;
  x.fillText(hud?.phase ?? "", 492, 27);
  x.textAlign = "center"; x.fillStyle = "#f4f4f6"; x.font = `700 96px ${MONO}`;
  x.fillText(hud?.clock ?? "0:00", 256, 128);
  x.fillStyle = "#2ee6c9"; x.font = `700 40px ${MONO}`;
  x.fillText(String(hud?.points ?? 0), 256, 206);
  x.fillStyle = "#b9a7c9"; x.font = `500 16px ${FONT}`;
  x.fillText(hud?.label ?? "", 256, 238);
}
