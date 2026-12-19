/** GLSL ES 1.00 sources (run on WebGL2 and WebGL1). Compiled with gl.shaderSource: no eval involved. */

export const ATTR = { pos: 0, nrm: 1, col: 2, uv: 3, mat: 4, off: 5, icol: 6 } as const;

const HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

export const MAIN_VS = (inst: boolean) => `${inst ? "#define INST\n" : ""}
precision highp float;
attribute vec3 a_pos; attribute vec3 a_nrm; attribute vec4 a_col; attribute vec2 a_uv; attribute vec4 a_mat;
#ifdef INST
attribute vec4 i_off; attribute vec4 i_col;
#endif
uniform mat4 u_vp; uniform mat4 u_light;
varying vec3 v_pos; varying vec3 v_nrm; varying vec4 v_col; varying vec2 v_uv; varying vec4 v_mat; varying vec4 v_ls;
void main() {
  vec3 p = a_pos; vec4 c = a_col;
#ifdef INST
  p = a_pos * i_off.w + i_off.xyz;
  c = vec4(mix(a_col.rgb, a_col.rgb * i_col.rgb, step(0.5, a_col.a)), i_col.a);
#endif
  v_pos = p; v_nrm = a_nrm; v_col = c; v_uv = a_uv; v_mat = a_mat;
  v_ls = u_light * vec4(p, 1.0);
  gl_Position = u_vp * vec4(p, 1.0);
}`;

export const MAIN_FS = (pcf: boolean) => `${pcf ? "#define PCF\n" : ""}${HEAD}
uniform sampler2D u_shadow; uniform sampler2D u_foam; uniform sampler2D u_atlas; uniform sampler2D u_board; uniform sampler2D u_banner; uniform sampler2D u_bumper;
uniform vec3 u_eye; uniform vec3 u_key; uniform vec3 u_keyCol; uniform vec3 u_fill; uniform vec3 u_fillCol;
uniform vec3 u_sky; uniform vec3 u_ground; uniform vec3 u_fog; uniform float u_fogD; uniform vec2 u_res; uniform float u_vig;
uniform float u_shadowSize; uniform float u_shadowOn; uniform float u_tile;
varying vec3 v_pos; varying vec3 v_nrm; varying vec4 v_col; varying vec2 v_uv; varying vec4 v_mat; varying vec4 v_ls;

vec3 lin(vec3 c) { return c * c * (c * 0.3 + 0.7); }
float unpack(vec4 c) { return dot(c, vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float shadowAt(vec3 n) {
  if (u_shadowOn < 0.5) return 1.0;
  vec3 p = v_ls.xyz / v_ls.w * 0.5 + 0.5;
  if (p.x <= 0.0 || p.x >= 1.0 || p.y <= 0.0 || p.y >= 1.0 || p.z >= 1.0) return 1.0;
  float bias = 0.0006 + 0.0025 * (1.0 - clamp(dot(n, u_key), 0.0, 1.0));
  float d = p.z - bias, s = 0.0, texel = 1.0 / u_shadowSize;
#ifdef PCF
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    s += d > unpack(texture2D(u_shadow, p.xy + vec2(float(x), float(y)) * texel * 1.25)) ? 0.0 : 1.0;
  }
  return s / 9.0;
#else
  return d > unpack(texture2D(u_shadow, p.xy)) ? 0.0 : 1.0;
#endif
}

float seamDist(float x, float y) {
  float t = u_tile, a = 0.012;
  float s = step(0.5, fract(y / t * 6.0)) * 2.0 - 1.0;
  float u = fract((x + s * a) / t);
  float d = min(u, 1.0 - u) * t;
  float e = fract(y / t * 12.0);
  float dy = min(e, 1.0 - e) * t / 12.0;
  float ux = fract(x / t);
  float dx0 = min(ux, 1.0 - ux) * t;
  return min(d, dx0 < a ? dy : 1.0);
}
float seam(vec2 p, float w) {
  float d = min(seamDist(p.x, p.y), seamDist(p.y, p.x));
  return mix(0.55, 1.0, smoothstep(w * 0.4, w, d));
}

void main() {
  vec3 n = normalize(v_nrm);
  if (!gl_FrontFacing) n = -n;
  vec4 base = v_col;
  float tex = v_mat.w;
  float spec = v_mat.x, gloss = v_mat.y, emit = v_mat.z;
  if (tex > 0.5 && tex < 1.5) base = texture2D(u_atlas, v_uv);
  else if (tex > 1.5 && tex < 2.5) base = texture2D(u_board, v_uv);
  else if (tex > 2.5 && tex < 3.5) base = texture2D(u_banner, v_uv);
  else if (tex > 3.5 && tex < 4.5) { vec4 t = texture2D(u_bumper, v_uv); base = vec4(mix(base.rgb, t.rgb, t.a), 1.0); }
  else if (tex > 4.5 && tex < 5.5) {
    float g = texture2D(u_foam, v_pos.xy * 1.7).r * 0.6 + texture2D(u_foam, v_pos.yx * 0.43 + 0.37).r * 0.4;
    vec2 cell = floor(v_pos.xy / u_tile);
    float tile = 0.94 + hash(cell) * 0.1;
    float w = 0.003 + length(v_pos - u_eye) * 0.0016;
    base.rgb *= (0.78 + g * 0.42) * tile * seam(v_pos.xy, w);
  } else if (tex > 5.5) {
    float f = texture2D(u_foam, v_pos.xy * vec2(6.0, 0.9)).r;
    base.rgb *= 0.9 + f * 0.2; gloss *= 0.7 + f * 0.6;
  }
  vec3 albedo = lin(base.rgb);
  vec3 V = normalize(u_eye - v_pos);
  float ndl = max(dot(n, u_key), 0.0);
  float sh = ndl > 0.0 ? shadowAt(n) : 0.0;
  vec3 H = normalize(u_key + V);
  float shin = exp2(gloss * 10.0 + 1.0);
  float sp = spec * pow(max(dot(n, H), 0.0), shin) * (shin + 8.0) / 80.0;
  vec3 H2 = normalize(u_fill + V);
  float sp2 = spec * pow(max(dot(n, H2), 0.0), shin) * (shin + 8.0) / 240.0;
  float fres = pow(1.0 - max(dot(n, V), 0.0), 5.0);
  vec3 hemi = mix(u_ground, u_sky, n.z * 0.5 + 0.5);
  vec3 col = albedo * (hemi + u_keyCol * ndl * sh + u_fillCol * max(dot(n, u_fill), 0.0));
  col += u_keyCol * sp * sh + u_fillCol * sp2 + hemi * fres * spec * 0.35;
  col = mix(col, albedo * 1.35, emit);
  float alpha = base.a;
  if (alpha < 0.99) alpha = clamp(alpha + fres * 0.45 + sp * 0.2, 0.0, 1.0);
  float dist = length(v_pos - u_eye);
  col = mix(col, u_fog, (1.0 - exp(-dist * u_fogD)) * 0.9);
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  vec2 q = gl_FragCoord.xy / u_res - 0.5;
  col *= 1.0 - u_vig * dot(q, q) * 1.7;
  gl_FragColor = vec4(sqrt(max(col, 0.0)), alpha);
}`;

export const SHADOW_VS = (inst: boolean) => `${inst ? "#define INST\n" : ""}
precision highp float;
attribute vec3 a_pos;
#ifdef INST
attribute vec4 i_off;
#endif
uniform mat4 u_light;
void main() {
  vec3 p = a_pos;
#ifdef INST
  p = a_pos * i_off.w + i_off.xyz;
#endif
  gl_Position = u_light * vec4(p, 1.0);
}`;

export const SHADOW_FS = `${HEAD}
void main() {
  vec4 e = fract(vec4(1.0, 255.0, 65025.0, 16581375.0) * gl_FragCoord.z);
  e -= e.yzww * vec4(1.0 / 255.0, 1.0 / 255.0, 1.0 / 255.0, 0.0);
  gl_FragColor = e;
}`;
