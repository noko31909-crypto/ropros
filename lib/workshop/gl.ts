/**
 * WebGL renderer for the 3D workshop: one buffer per part drawn with its own matrix, soft shadows, reflections of a
 * painted studio. World units are 100 mm. `WorkshopGL.create` returns null when WebGL is missing.
 */
import type { V3 } from "../ftc/sim/render3d.ts";
import { fitShadowCamera, identity, lookAt, mul, perspective, scale, type M4 } from "../ftc/sim/gl/math.ts";
import { ATTR, SHADOW_FS } from "../ftc/sim/gl/shaders.ts";
import { FS, SHADOW_VS, VS } from "./shaders.ts";

type GL = WebGLRenderingContext | WebGL2RenderingContext;
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
export type Rgba = [number, number, number, number];
/** `glass` parts are drawn last, see-through; `alpha` fades a part in or out; `ghost` is a tinted outline shape. */
export type Item<Id extends string = string> = { mesh: Id; m: M4; tint?: Rgba; ghost?: boolean; glass?: boolean; alpha?: number };
/** What a scene is made of: meshes by id and the painted textures. `ground` meshes cast no shadow. */
export type Kit = {
  build: (id: string) => Float32Array; ground: readonly string[];
  atlas: () => HTMLCanvasElement; mat: (size: number) => HTMLCanvasElement; floor: (size: number) => HTMLCanvasElement;
  screen: { w: number; h: number; draw: (c: HTMLCanvasElement, text: string) => void };
};
/** A soft glowing disc facing the camera; `add` = light, otherwise smoke. Position in world units. */
export type Sprite = { p: V3; r: number; col: Rgba; add: boolean; ring?: boolean };
export type View = { eye: V3; target: V3; fov: number };
export type Frame = { view: View; items: Item[]; wires: Float32Array | null; wiresM: M4; sprites: Sprite[]; screen: string; scene: "bench" | "arena"; focus: V3; reach?: number };

export const UNIT = 0.01;
const toUnits = scale(UNIT, UNIT, UNIT);
const KEY: V3 = (() => { const v: V3 = [-0.42, -0.5, 0.95], l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; })();
/** The room around the bench, in linear light. */
const BG: V3 = [0.80, 0.79, 0.84];
/** The same colour after the shader's tone curve, for the part of the picture nothing covers. */
const CLEAR = BG.map((c) => { const v = c * 1.02; return Math.sqrt((v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14)); }) as V3;

export const viewProjection = (v: View, aspect: number): M4 => mul(perspective(v.fov, aspect, 0.15, 120), lookAt(v.eye, v.target));

export class WorkshopGL {
  private gl: GL;
  private main: Prog; private shadow: Prog;
  private meshes = new Map<string, { b: WebGLBuffer; n: number }>();
  private vbWires: WebGLBuffer; private wireData: Float32Array | null = null; private wireCount = 0;
  private vbSprites: WebGLBuffer;
  private tex: Partial<Record<"atlas" | "screen" | "mat" | "floor", WebGLTexture>> = {};
  private shadowFb: WebGLFramebuffer; private shadowTex: WebGLTexture;
  private screenCanvas: HTMLCanvasElement; private screenKey = "";
  private lost = false; private lowPower: boolean; private kit: Kit;

  static create(canvas: HTMLCanvasElement, kit: Kit, opts: { lowPower?: boolean } = {}): WorkshopGL | null {
    const attrs: WebGLContextAttributes = { antialias: true, alpha: false, depth: true, stencil: false, premultipliedAlpha: false, powerPreference: opts.lowPower ? "low-power" : "high-performance" };
    let gl: GL | null = null;
    try { gl = (canvas.getContext("webgl2", attrs) ?? canvas.getContext("webgl", attrs)) as GL | null; } catch { gl = null; }
    if (!gl) return null;
    try { return new WorkshopGL(gl, kit, !!opts.lowPower); } catch { return null; }
  }

  private constructor(gl: GL, kit: Kit, lowPower: boolean) {
    this.gl = gl; this.kit = kit; this.lowPower = lowPower;
    this.main = this.program(VS, FS(!lowPower));
    this.shadow = this.program(SHADOW_VS, SHADOW_FS);
    this.vbWires = this.buffer(); this.vbSprites = this.buffer();
    const sh = this.makeShadow(this.shadowSize);
    this.shadowFb = sh.fb; this.shadowTex = sh.tex;
    this.screenCanvas = document.createElement("canvas"); this.screenCanvas.width = kit.screen.w; this.screenCanvas.height = kit.screen.h;
    gl.canvas.addEventListener("webglcontextlost", () => { this.lost = true; });
  }
  private get shadowSize() { return this.lowPower ? 1024 : 2048; }
  get contextLost() { return this.lost || this.gl.isContextLost(); }

  /** Redraws the printed textures, for when the web fonts arrive after the first frame. */
  refreshText() { for (const k of ["atlas", "mat", "floor"] as const) { const t = this.tex[k]; if (t) { this.gl.deleteTexture(t); delete this.tex[k]; } } this.screenKey = ""; }

  private buffer(): WebGLBuffer { const b = this.gl.createBuffer(); if (!b) throw new Error("buffer"); return b; }
  private mesh(id: string) {
    let m = this.meshes.get(id);
    if (!m) {
      const data = this.kit.build(id), gl = this.gl;
      m = { b: this.buffer(), n: data.length / 16 };
      gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      this.meshes.set(id, m);
    }
    return m;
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
    for (const [i, n] of [[ATTR.pos, "a_pos"], [ATTR.nrm, "a_nrm"], [ATTR.col, "a_col"], [ATTR.uv, "a_uv"], [ATTR.mat, "a_mat"]] as const) gl.bindAttribLocation(p, i, n);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
    const u: Prog["u"] = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); if (info) u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }

  private canvasTexture(c: HTMLCanvasElement, into?: WebGLTexture): WebGLTexture {
    const gl = this.gl, t = into ?? gl.createTexture();
    if (!t) throw new Error("texture");
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    const npot = (c.width & (c.width - 1)) !== 0 || (c.height & (c.height - 1)) !== 0;
    const mip = !npot || (typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }
  private textures(scene: Frame["scene"]) {
    const big = this.lowPower ? 1024 : 2048;
    this.tex.atlas ??= this.canvasTexture(this.kit.atlas());
    this.tex.screen ??= this.canvasTexture(this.screenCanvas);
    if (scene === "bench") this.tex.mat ??= this.canvasTexture(this.kit.mat(big));
    else this.tex.floor ??= this.canvasTexture(this.kit.floor(big));
  }

  private makeShadow(size: number) {
    const gl = this.gl;
    const tex = gl.createTexture(), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer();
    if (!tex || !fb || !rb) throw new Error("shadow");
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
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

  private bind(buf: WebGLBuffer, full: boolean) {
    const gl = this.gl, s = 64;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(ATTR.pos); gl.vertexAttribPointer(ATTR.pos, 3, gl.FLOAT, false, s, 0);
    for (const [i, n, o] of [[ATTR.nrm, 3, 12], [ATTR.col, 4, 24], [ATTR.uv, 2, 40], [ATTR.mat, 4, 48]] as const) {
      if (full) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, s, o); } else gl.disableVertexAttribArray(i);
    }
  }

  render(f: Frame, w: number, h: number): void {
    const gl = this.gl;
    if (this.contextLost) return;
    this.textures(f.scene);
    if (f.screen !== this.screenKey) { this.screenKey = f.screen; this.kit.screen.draw(this.screenCanvas, f.screen); this.canvasTexture(this.screenCanvas, this.tex.screen); }
    if (f.wires !== this.wireData) {
      this.wireData = f.wires; this.wireCount = (f.wires?.length ?? 0) / 16;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbWires); gl.bufferData(gl.ARRAY_BUFFER, f.wires ?? new Float32Array(0), gl.DYNAMIC_DRAW);
    }
    const [fx, fy] = f.focus, R = f.reach ?? (f.scene === "bench" ? 3.3 : 4.2);
    const pts: V3[] = [];
    for (const x of [-R, R]) for (const y of [-R, R]) for (const z of [0, 1.5]) pts.push([fx + x, fy + y, z]);
    const light = fitShadowCamera(KEY, pts, 0.05).vp;
    const fading = (i: Item) => i.alpha !== undefined && i.alpha < 1;
    const solid = f.items.filter((i) => !i.ghost && !i.glass && !fading(i)), ghosts = f.items.filter((i) => i.ghost || (fading(i) && !i.glass));
    const far = (i: Item) => Math.hypot(i.m[12]! - f.view.eye[0], i.m[13]! - f.view.eye[1], i.m[14]! - f.view.eye[2]);
    const glass = f.items.filter((i) => i.glass && !i.ghost).sort((a, b) => far(b) - far(a));
    const matrix = (m: M4) => mul(m, toUnits);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFb);
    gl.viewport(0, 0, this.shadowSize, this.shadowSize);
    gl.clearColor(1, 1, 1, 1);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.shadow.p);
    gl.uniformMatrix4fv(this.shadow.u.u_light ?? null, false, light);
    for (const it of solid) {
      if (this.kit.ground.includes(it.mesh)) continue;
      const m = this.mesh(it.mesh);
      gl.uniformMatrix4fv(this.shadow.u.u_model ?? null, false, matrix(it.m));
      this.bind(m.b, false); gl.drawArrays(gl.TRIANGLES, 0, m.n);
    }
    if (this.wireCount) { gl.uniformMatrix4fv(this.shadow.u.u_model ?? null, false, matrix(f.wiresM)); this.bind(this.vbWires, false); gl.drawArrays(gl.TRIANGLES, 0, this.wireCount); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    gl.viewport(0, 0, w, h);
    gl.clearColor(CLEAR[0], CLEAR[1], CLEAR[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const u = this.main.u;
    gl.useProgram(this.main.p);
    gl.uniformMatrix4fv(u.u_vp ?? null, false, viewProjection(f.view, w / h));
    gl.uniformMatrix4fv(u.u_light ?? null, false, light);
    gl.uniform3fv(u.u_eye ?? null, f.view.eye); gl.uniform3fv(u.u_key ?? null, KEY); gl.uniform3fv(u.u_bg ?? null, BG);
    gl.uniform2f(u.u_res ?? null, w, h); gl.uniform1f(u.u_shadowSize ?? null, this.shadowSize); gl.uniform1f(u.u_fade ?? null, f.scene === "bench" ? 9 : 34);
    const none = this.tex.atlas!;
    ([["u_shadow", this.shadowTex], ["u_atlas", none], ["u_screen", this.tex.screen!], ["u_mat", this.tex.mat ?? none], ["u_floor", this.tex.floor ?? none]] as const)
      .forEach(([name, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name] ?? null, i); });
    const draw = (it: Item) => {
      const m = this.mesh(it.mesh);
      gl.uniformMatrix4fv(u.u_model ?? null, false, matrix(it.m));
      gl.uniform4fv(u.u_tint ?? null, it.tint ?? [0, 0, 0, 0]); gl.uniform1f(u.u_ghost ?? null, it.ghost ? 1 : 0); gl.uniform1f(u.u_alpha ?? null, it.alpha ?? 1);
      this.bind(m.b, true); gl.drawArrays(gl.TRIANGLES, 0, m.n);
    };
    solid.forEach(draw);
    if (this.wireCount) {
      gl.uniformMatrix4fv(u.u_model ?? null, false, matrix(f.wiresM)); gl.uniform4fv(u.u_tint ?? null, [0, 0, 0, 0]); gl.uniform1f(u.u_ghost ?? null, 0); gl.uniform1f(u.u_alpha ?? null, 1);
      this.bind(this.vbWires, true); gl.drawArrays(gl.TRIANGLES, 0, this.wireCount);
    }
    gl.enable(gl.BLEND); gl.depthMask(false);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    // Clear acrylic: the far faces first, then the near ones, so both edges of a plate show.
    if (glass.length) { gl.enable(gl.CULL_FACE); for (const it of glass) { gl.cullFace(gl.FRONT); draw(it); gl.cullFace(gl.BACK); draw(it); } gl.disable(gl.CULL_FACE); }
    ghosts.forEach(draw);
    this.drawSprites(f);
    gl.depthMask(true); gl.disable(gl.BLEND);
  }

  private drawSprites(f: Frame) {
    if (!f.sprites.length) return;
    const gl = this.gl, { eye, target } = f.view, u = this.main.u;
    const v = lookAt(eye, target), r: V3 = [v[0]!, v[4]!, v[8]!], up: V3 = [v[1]!, v[5]!, v[9]!];
    const data: number[] = [];
    gl.uniform1f(u.u_alpha ?? null, 1);
    const sorted = [...f.sprites].sort((a, b) => Number(a.add) - Number(b.add));
    for (const s of sorted) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const) {
      data.push(s.p[0] + (r[0] * a + up[0] * b) * s.r, s.p[1] + (r[1] * a + up[1] * b) * s.r, s.p[2] + (r[2] * a + up[2] * b) * s.r, 0, 0, 1, ...s.col, a / 2 + 0.5, b / 2 + 0.5, 0, 1, 1, s.ring ? 6 : 5);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbSprites); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    gl.uniformMatrix4fv(u.u_model ?? null, false, identity());
    this.bind(this.vbSprites, true);
    const smoke = sorted.filter((s) => !s.add).length;
    if (smoke) gl.drawArrays(gl.TRIANGLES, 0, smoke * 6);
    if (smoke < sorted.length) { gl.drawArrays(gl.TRIANGLES, smoke * 6, (sorted.length - smoke) * 6); }
  }

  dispose() { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
}
