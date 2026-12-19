/**
 * WebGL renderer for the FLL practice table. It reuses the FTC arena's shaders, mesh builder and maths:
 * key + fill light, hemisphere ambient, PCF shadow map, fog, tone map. The mat is a canvas texture
 * drawn from the same regions the colour sensor reads. `FllGL.create` returns null when WebGL is missing.
 */
import type { Camera, V3 } from "../../ftc/sim/render3d.ts";
import { fitShadowCamera, lookAt, mul, perspective, rotZ, translate, type M4 } from "../../ftc/sim/gl/math.ts";
import { MAT, MeshBuilder, TEX, type Mat } from "../../ftc/sim/gl/mesh.ts";
import { ATTR, MAIN_FS, MAIN_VS, SHADOW_FS, SHADOW_VS } from "../../ftc/sim/gl/shaders.ts";
import { foamTexture } from "../../ftc/sim/gl/textures.ts";
import { DOCKS, DOCK_HALF, LAUNCH, LAUNCH_R, LINES, LINE_HALF, MAT as MAT_AREA, MAT_ART, OUTLINE_HALF, TABLE, canopyTile, type Region, type XY } from "./field.ts";
import { CHIPS, CHIP_HALF } from "./missions.ts";
import type { Pose } from "./robot.ts";
import { missionPrims, robotPrims, tablePrims, type Finish, type Prim } from "./scene.ts";
import type { FllWorld } from "./world.ts";

type GL = WebGLRenderingContext | WebGL2RenderingContext;
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

export type FllHud = { clock: string; points: number; label: string };
export type FllFrame = { cam: Camera; zoom: number; world: FllWorld; pose: Pose; arm: number; wheels: [number, number]; hud?: FllHud };

const MATS: Record<Finish, Mat> = { plastic: MAT.plastic, rubber: MAT.rubber, matte: MAT.matte, metal: MAT.metal, glow: MAT.glow };
const MAT_SURFACE: Mat = [0.05, 0.22, 0, TEX.banner];
const KEY = norm([0.35, -0.45, 0.82]);
const FILL = norm([-0.55, 0.6, 0.4]);
const FOG: V3 = [0.055, 0.03, 0.075];
function norm(v: V3): V3 { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

/** Adds shape primitives to a mesh. */
export function addPrims(mb: MeshBuilder, prims: Prim[]) {
  for (const p of prims) {
    const m = MATS[p.f];
    if (p.k === "box") {
      mb.xf = mul(translate(p.c[0], p.c[1], p.c[2]), rotZ(p.yaw));
      mb.box([0, 0, 0], p.half, p.color, m, false);
      mb.xf = null;
    } else if (p.k === "beam") mb.beam(p.a, p.b, p.t, p.color, m);
    else mb.cylinder(p.a, p.b, p.r, 16, p.color, m, true, p.phase);
  }
}

/** The static table mesh: walls, table, mat quad, floor and the scoreboard. */
export function buildTable(): { data: Float32Array; shadowPts: V3[] } {
  const mb = new MeshBuilder();
  addPrims(mb, tablePrims());
  const { w, h } = TABLE, z = 0.0008;
  mb.quad([0, 0, z], [w, 0, z], [w, h, z], [0, h, z], [255, 255, 255], MAT_SURFACE);
  mb.quad([-6, -6, -0.72], [w + 6, -6, -0.72], [w + 6, h + 6, -0.72], [-6, h + 6, -0.72], [34, 22, 44], MAT.matte);
  const bx = w / 2, by = h + 0.75, bw = 0.62, bz = 0.25, bh = 0.31;
  mb.box([bx, by + 0.025, bz + bh / 2], [bw / 2 + 0.03, 0.02, bh / 2 + 0.03], [20, 14, 28], MAT.metal, true);
  mb.quad([bx - bw / 2, by, bz], [bx + bw / 2, by, bz], [bx + bw / 2, by, bz + bh], [bx - bw / 2, by, bz + bh], [255, 255, 255], MAT.board);
  mb.beam([bx, by + 0.03, -0.72], [bx, by + 0.03, bz], 0.04, [40, 30, 50], MAT.metal);
  const shadowPts: V3[] = [];
  for (const x of [-0.05, w + 0.05]) for (const y of [-0.05, h + 0.05]) for (const zz of [-0.03, 0.3]) shadowPts.push([x, y, zz]);
  return { data: mb.toArray(), shadowPts };
}

/* ---------- canvas textures ---------- */

const FONT = "'IBM Plex Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, monospace";
let matCache: { w: number; c: HTMLCanvasElement } | null = null;

/** The mat texture: sensor regions plus mission number chips and dock outlines, as on the rulebook figure. */
export function matCanvas(w: number): HTMLCanvasElement {
  if (matCache && matCache.w === w) return matCache.c;
  const h = w / 2;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d");
  if (!x) return c;
  const s = w / TABLE.w, sy = h / TABLE.h;
  const px = (mx: number, my: number): [number, number] => [mx * s, (TABLE.h - my) * sy];
  const rgb = (r: Region) => `rgb(${MAT_ART.rgb(r).join(",")})`;
  const rr = (x0: number, y0: number, ww: number, hh: number, r: number) => { x.beginPath(); if (typeof x.roundRect === "function") x.roundRect(x0, y0, ww, hh, r); else x.rect(x0, y0, ww, hh); };
  const rect = (r: readonly number[], fill: string) => { const [a, b] = [px(r[0]!, r[3]!), px(r[2]!, r[1]!)]; x.fillStyle = fill; x.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); };
  const stroke = (pts: XY[], half: number, col: string) => {
    x.strokeStyle = col; x.lineWidth = half * 2 * s; x.lineCap = "round"; x.lineJoin = "round";
    x.beginPath(); pts.forEach((p, i) => { const [a, b] = px(p[0], p[1]); if (i) x.lineTo(a, b); else x.moveTo(a, b); }); x.stroke();
  };
  x.fillStyle = rgb("table"); x.fillRect(0, 0, w, h);
  const tile = document.createElement("canvas");
  tile.width = tile.height = 256;
  const tx = tile.getContext("2d");
  if (tx) { const id = tx.createImageData(256, 256); id.data.set(canopyTile(256)); tx.putImageData(id, 0, 0); }
  const pat = x.createPattern(tile, "repeat");
  const [m0] = px(MAT_AREA.x0, TABLE.h), [m1] = px(MAT_AREA.x1, 0);
  x.fillStyle = pat ?? rgb("forest"); x.fillRect(m0, 0, m1 - m0, h);
  for (const r of MAT_ART.paths) stroke(r.pts, r.half, rgb("path"));
  rect(MAT_ART.farm, rgb("farm"));
  x.fillStyle = "rgba(0,0,0,0.08)";
  for (let fx = MAT_ART.farm[0]; fx < MAT_ART.farm[2]; fx += 0.05) { const [a, b] = px(fx, MAT_ART.farm[3]); x.fillRect(a, b, 0.025 * s, (MAT_ART.farm[3] - MAT_ART.farm[1]) * sy); }
  for (const f of MAT_ART.fields) rect(f, rgb("city"));
  rect(MAT_ART.port, rgb("road"));
  for (const r of MAT_ART.roads) stroke(r.pts, r.half, rgb("road"));
  for (const r of MAT_ART.rivers) stroke(r.pts, r.half, rgb("river"));
  for (const r of MAT_ART.rivers) stroke(r.pts, r.half * 0.45, "rgba(255,255,255,0.12)");
  for (const d of Object.values(DOCKS)) { const [a, b] = px(d[0] - DOCK_HALF, d[1] + DOCK_HALF); x.fillStyle = rgb("dock"); x.fillRect(a, b, DOCK_HALF * 2 * s, DOCK_HALF * 2 * sy); }
  x.save(); x.beginPath(); x.rect(m0, 0, m1 - m0, h); x.clip();
  for (const [c, arc] of [[LAUNCH.left, "arcRed"], [LAUNCH.right, "arcBlue"]] as const) {
    const [a, b] = px(c[0], c[1]);
    x.save(); x.beginPath(); x.ellipse(a, b, LAUNCH_R * s, LAUNCH_R * sy, 0, 0, Math.PI * 2); x.fillStyle = rgb("home"); x.fill(); x.clip();
    x.strokeStyle = "rgba(60,60,80,0.16)"; x.lineWidth = Math.max(1, 0.0015 * s);
    for (let g = 0; g <= LAUNCH_R + 0.05; g += 0.05) {
      const [gx] = px(c[0] + (arc === "arcRed" ? g : -g), 0), [, gy] = px(0, g);
      x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, h); x.moveTo(0, gy); x.lineTo(w, gy); x.stroke();
    }
    x.restore();
    x.beginPath(); x.ellipse(a, b, (LAUNCH_R - 0.006) * s, (LAUNCH_R - 0.006) * sy, 0, 0, Math.PI * 2);
    x.strokeStyle = rgb(arc); x.lineWidth = 0.012 * s; x.stroke();
  }
  x.restore();
  for (const l of LINES) stroke(l, OUTLINE_HALF, rgb("white"));
  for (const l of LINES) stroke(l, LINE_HALF, rgb("black"));
  for (const d of Object.values(DOCKS)) {
    const [cx, cy] = px(d[0], d[1]), r = DOCK_HALF * s;
    x.strokeStyle = "#d62834"; x.lineWidth = 0.008 * s;
    rr(cx - r, cy - r, r * 2, r * 2, r * 0.35); x.stroke();
  }
  x.textAlign = "center"; x.textBaseline = "middle";
  for (const ch of CHIPS) {
    const [cx, cy] = px(ch.c[0], ch.c[1]), r = CHIP_HALF * s;
    x.fillStyle = "#d62834";
    rr(cx - r, cy - r, r * 2, r * 2, r * 0.3); x.fill();
    x.fillStyle = "#ffffff"; x.font = `700 ${Math.round(r * 1.25)}px ${FONT}`;
    x.fillText(String(ch.id).padStart(2, "0"), cx, cy + r * 0.05);
  }
  matCache = { w, c };
  return c;
}

function drawBoard(c: HTMLCanvasElement, hud?: FllHud) {
  const x = c.getContext("2d");
  if (!x) return;
  x.fillStyle = "#0d0714"; x.fillRect(0, 0, 512, 256);
  x.fillStyle = "#241132"; x.fillRect(0, 0, 512, 52);
  x.fillStyle = "#d993ff"; x.textBaseline = "middle"; x.textAlign = "left";
  x.font = `700 30px ${FONT}`; x.fillText("ropros", 20, 27);
  x.fillStyle = "#fff9ff"; x.textAlign = "right"; x.font = `500 20px ${FONT}`;
  x.fillText("FLL practice", 492, 27);
  x.textAlign = "center"; x.font = `700 96px ${MONO}`;
  x.fillText(hud?.clock ?? "2:30", 256, 128);
  x.fillStyle = "#2ee6c9"; x.font = `700 40px ${MONO}`;
  x.fillText(String(hud?.points ?? 0), 256, 206);
  x.fillStyle = "#b9a7c9"; x.font = `500 16px ${FONT}`;
  x.fillText(hud?.label ?? "", 256, 238);
}

export class FllGL {
  private gl: GL;
  private main: Prog; private shadow: Prog;
  private vbStatic: WebGLBuffer; private staticCount: number; private vbDyn: WebGLBuffer;
  private tex: Record<"foam" | "dummy" | "board" | "mat", WebGLTexture>;
  private shadowFb: WebGLFramebuffer; private shadowTex: WebGLTexture; private shadowSize: number;
  private lightVp: M4;
  private boardCanvas: HTMLCanvasElement; private boardKey = "";
  private lost = false;

  static create(canvas: HTMLCanvasElement, opts: { lowPower?: boolean } = {}): FllGL | null {
    const attrs: WebGLContextAttributes = { antialias: true, alpha: false, depth: true, stencil: false, premultipliedAlpha: false, powerPreference: opts.lowPower ? "low-power" : "high-performance" };
    let gl: GL | null = null;
    try { gl = (canvas.getContext("webgl2", attrs) ?? canvas.getContext("webgl", attrs)) as GL | null; } catch { gl = null; }
    if (!gl) return null;
    try { return new FllGL(gl, !!opts.lowPower); } catch { return null; }
  }

  private constructor(gl: GL, lowPower: boolean) {
    this.gl = gl;
    this.main = this.program(MAIN_VS(false), MAIN_FS(!lowPower));
    this.shadow = this.program(SHADOW_VS(false), SHADOW_FS);
    const table = buildTable();
    this.vbStatic = this.buffer(table.data, gl.STATIC_DRAW); this.staticCount = table.data.length / 16;
    this.vbDyn = this.buffer(new Float32Array(0), gl.DYNAMIC_DRAW);
    this.shadowSize = lowPower ? 1024 : 2048;
    const sh = this.makeShadow(this.shadowSize);
    this.shadowFb = sh.fb; this.shadowTex = sh.tex;
    this.lightVp = fitShadowCamera(KEY, table.shadowPts, 0.04).vp;
    this.boardCanvas = document.createElement("canvas"); this.boardCanvas.width = 512; this.boardCanvas.height = 256;
    const dummy = document.createElement("canvas"); dummy.width = dummy.height = 2;
    this.tex = {
      foam: this.texture(128, 128, foamTexture(128, 24)),
      dummy: this.canvasTexture(dummy),
      board: this.canvasTexture(this.boardCanvas),
      mat: this.canvasTexture(matCanvas(lowPower ? 1024 : 2048)),
    };
    gl.canvas.addEventListener("webglcontextlost", () => { this.lost = true; });
  }

  get contextLost() { return this.lost || this.gl.isContextLost(); }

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
    gl.bindAttribLocation(p, ATTR.uv, "a_uv"); gl.bindAttribLocation(p, ATTR.mat, "a_mat");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
    const u: Prog["u"] = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); if (info) u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }

  private texture(w: number, h: number, data: Uint8Array): WebGLTexture {
    const gl = this.gl, t = gl.createTexture();
    if (!t) throw new Error("texture");
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    this.params(true);
    return t;
  }
  private canvasTexture(c: HTMLCanvasElement): WebGLTexture {
    const t = this.gl.createTexture();
    if (!t) throw new Error("texture");
    this.updateCanvasTexture(t, c);
    return t;
  }
  private updateCanvasTexture(t: WebGLTexture, c: HTMLCanvasElement) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    this.params(false);
  }
  private params(repeat: boolean) {
    const gl = this.gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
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

  private bindMesh(buf: WebGLBuffer, full: boolean) {
    const gl = this.gl, s = 16 * 4;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(ATTR.pos);
    gl.vertexAttribPointer(ATTR.pos, 3, gl.FLOAT, false, s, 0);
    const rest: [number, number, number][] = [[ATTR.nrm, 3, 12], [ATTR.col, 4, 24], [ATTR.uv, 2, 40], [ATTR.mat, 4, 48]];
    for (const [i, n, o] of rest) {
      if (full) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, s, o); } else gl.disableVertexAttribArray(i);
    }
  }

  private setMain(vp: M4, eye: V3, w: number, h: number) {
    const gl = this.gl, u = this.main.u;
    gl.useProgram(this.main.p);
    gl.uniformMatrix4fv(u.u_vp ?? null, false, vp);
    gl.uniformMatrix4fv(u.u_light ?? null, false, this.lightVp);
    gl.uniform3fv(u.u_eye ?? null, eye);
    gl.uniform3fv(u.u_key ?? null, KEY); gl.uniform3fv(u.u_keyCol ?? null, [2.25, 2.12, 1.98]);
    gl.uniform3fv(u.u_fill ?? null, FILL); gl.uniform3fv(u.u_fillCol ?? null, [0.34, 0.37, 0.52]);
    gl.uniform3fv(u.u_sky ?? null, [0.4, 0.38, 0.48]); gl.uniform3fv(u.u_ground ?? null, [0.12, 0.09, 0.13]);
    gl.uniform3fv(u.u_fog ?? null, FOG); gl.uniform1f(u.u_fogD ?? null, 0.08);
    gl.uniform2f(u.u_res ?? null, w, h); gl.uniform1f(u.u_vig ?? null, 0.5);
    gl.uniform1f(u.u_shadowSize ?? null, this.shadowSize); gl.uniform1f(u.u_shadowOn ?? null, 1);
    gl.uniform1f(u.u_tile ?? null, 0.6);
    const units: [string, WebGLTexture][] = [["u_shadow", this.shadowTex], ["u_foam", this.tex.foam], ["u_atlas", this.tex.dummy], ["u_board", this.tex.board], ["u_banner", this.tex.mat], ["u_bumper", this.tex.dummy]];
    units.forEach(([name, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name] ?? null, i); });
  }

  render(f: FllFrame, w: number, h: number): void {
    const gl = this.gl;
    if (this.contextLost) return;
    const key = f.hud ? `${f.hud.clock}|${f.hud.points}|${f.hud.label}` : "-";
    if (key !== this.boardKey) { this.boardKey = key; drawBoard(this.boardCanvas, f.hud); this.updateCanvasTexture(this.tex.board, this.boardCanvas); }

    const dyn = new MeshBuilder();
    for (const m of f.world.missions) addPrims(dyn, missionPrims(m));
    addPrims(dyn, robotPrims(f.pose, f.arm, f.wheels));
    const data = dyn.toArray();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbDyn);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const dynCount = dyn.count;

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFb);
    gl.viewport(0, 0, this.shadowSize, this.shadowSize);
    gl.clearColor(1, 1, 1, 1);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.shadow.p);
    gl.uniformMatrix4fv(this.shadow.u.u_light ?? null, false, this.lightVp);
    this.bindMesh(this.vbStatic, false);
    gl.drawArrays(gl.TRIANGLES, 0, this.staticCount);
    this.bindMesh(this.vbDyn, false);
    gl.drawArrays(gl.TRIANGLES, 0, dynCount);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    gl.viewport(0, 0, w, h);
    gl.clearColor(FOG[0], FOG[1], FOG[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const fov = 2 * Math.atan(Math.tan(f.cam.fov / 2) / f.zoom);
    const vp = mul(perspective(fov, w / h, 0.02, 30), lookAt(f.cam.eye, f.cam.target, f.cam.up ?? [0, 0, 1]));
    this.setMain(vp, f.cam.eye, w, h);
    this.bindMesh(this.vbStatic, true);
    gl.drawArrays(gl.TRIANGLES, 0, this.staticCount);
    this.bindMesh(this.vbDyn, true);
    gl.drawArrays(gl.TRIANGLES, 0, dynCount);
  }

  dispose() { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
}
