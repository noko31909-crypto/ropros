/** GLSL ES 1.00 for the workshop: metal/roughness shading lit by one key light and a painted studio around the bench. */
const HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

export const VS = `
precision highp float;
attribute vec3 a_pos; attribute vec3 a_nrm; attribute vec4 a_col; attribute vec2 a_uv; attribute vec4 a_mat;
uniform mat4 u_vp; uniform mat4 u_light; uniform mat4 u_model;
varying vec3 v_pos; varying vec3 v_nrm; varying vec4 v_col; varying vec2 v_uv; varying vec4 v_mat; varying vec4 v_ls;
void main() {
  vec4 w = u_model * vec4(a_pos, 1.0);
  v_pos = w.xyz; v_nrm = mat3(u_model[0].xyz, u_model[1].xyz, u_model[2].xyz) * a_nrm;
  v_col = a_col; v_uv = a_uv; v_mat = a_mat; v_ls = u_light * w;
  gl_Position = u_vp * w;
}`;

export const FS = (soft: boolean) => `${soft ? "#define SOFT\n" : ""}${HEAD}
uniform sampler2D u_shadow; uniform sampler2D u_atlas; uniform sampler2D u_screen; uniform sampler2D u_mat; uniform sampler2D u_floor;
uniform vec3 u_eye; uniform vec3 u_key; uniform vec3 u_bg; uniform vec2 u_res; uniform float u_shadowSize; uniform float u_fade;
uniform vec4 u_tint; uniform float u_ghost;
varying vec3 v_pos; varying vec3 v_nrm; varying vec4 v_col; varying vec2 v_uv; varying vec4 v_mat; varying vec4 v_ls;

vec3 lin(vec3 c) { return c * c * (c * 0.3 + 0.7); }
float unpack(vec4 c) { return dot(c, vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0)); }

float shadowAt(vec3 n) {
  vec3 p = v_ls.xyz / v_ls.w * 0.5 + 0.5;
  if (p.x <= 0.0 || p.x >= 1.0 || p.y <= 0.0 || p.y >= 1.0 || p.z >= 1.0) return 1.0;
  float d = p.z - (0.0012 + 0.004 * (1.0 - clamp(dot(n, u_key), 0.0, 1.0))), s = 0.0, texel = 1.0 / u_shadowSize;
#ifdef SOFT
  float a = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float ca = cos(a), sa = sin(a);
  for (int i = 0; i < 12; i++) {
    float t = (float(i) + 0.5) / 12.0, r = sqrt(t) * 3.2, h = float(i) * 2.399963;
    vec2 o = vec2(cos(h), sin(h)) * r; o = vec2(o.x * ca - o.y * sa, o.x * sa + o.y * ca);
    s += d > unpack(texture2D(u_shadow, p.xy + o * texel)) ? 0.0 : 1.0;
  }
  return s / 12.0;
#else
  for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) s += d > unpack(texture2D(u_shadow, p.xy + (vec2(float(x), float(y)) - 0.5) * texel * 1.6)) ? 0.0 : 1.0;
  return s / 4.0;
#endif
}

float slab(float x, float w, float e) { return smoothstep(-w - e, -w + e, x) - smoothstep(w - e, w + e, x); }
/* The room as a reflection sees it: dark walls, a large softbox overhead, a lilac strip at the back, a warm one in front. */
vec3 studio(vec3 d, float rough) {
  float e = 0.05 + rough * 0.55;
  vec3 c = mix(vec3(0.035, 0.033, 0.045), vec3(0.24, 0.235, 0.27), smoothstep(-0.35, 1.0, d.z));
  float up = max(d.z, 0.0);
  vec2 q = d.xy / (up + 0.25);
  c += vec3(2.5, 2.45, 2.4) * slab(q.x + 0.1, 0.75, e) * slab(q.y + 0.35, 0.42, e) * smoothstep(0.02, 0.35, d.z) / (1.0 + rough * 1.6);
  float az = atan(d.y, d.x);
  c += vec3(0.95, 0.8, 1.6) * slab(az - 1.9, 0.5, e) * slab(d.z - 0.3, 0.2, e) * 0.9;
  c += vec3(1.25, 1.0, 0.8) * slab(az + 0.35, 0.3, e) * slab(d.z - 0.35, 0.28, e) * 0.7;
  return c;
}

void main() {
  float tex = v_mat.w;
  if (tex > 4.5) { float r = length(v_uv - 0.5) * 2.0; float a = tex > 5.5 ? sqrt(max(0.0, 1.0 - abs(r - 0.78) * 6.5)) : smoothstep(1.0, 0.0, r); gl_FragColor = vec4(v_col.rgb, v_col.a * a * a); return; }
  vec3 n = normalize(v_nrm);
  if (!gl_FrontFacing) n = -n;
  vec3 V = normalize(u_eye - v_pos);
  float ndv = max(dot(n, V), 0.0);
  if (u_ghost > 0.5) { float f = pow(1.0 - ndv, 1.6); gl_FragColor = vec4(u_tint.rgb, u_tint.a * (0.22 + 0.78 * f)); return; }
  vec3 base = v_col.rgb;
  float metal = v_mat.x, rough = v_mat.y, emit = v_mat.z;
  if (tex > 0.5 && tex < 1.5) { vec4 t = texture2D(u_atlas, v_uv); base = mix(base, t.rgb, t.a); metal *= 1.0 - t.a * 0.7; }
  else if (tex > 1.5 && tex < 2.5) base = texture2D(u_screen, v_uv).rgb;
  else if (tex > 2.5 && tex < 3.5) base = texture2D(u_mat, v_uv).rgb;
  else if (tex > 3.5) base = texture2D(u_floor, v_uv).rgb;
  vec3 albedo = lin(base);
  vec3 f0 = mix(vec3(0.04), albedo, metal);
  float ndl = max(dot(n, u_key), 0.0), sh = ndl > 0.0 ? shadowAt(n) : 0.0;
  vec3 H = normalize(u_key + V);
  float ndh = max(dot(n, H), 0.0), a = max(rough * rough, 0.004), a2 = a * a;
  float dn = ndh * ndh * (a2 - 1.0) + 1.0;
  float D = a2 / (3.14159 * dn * dn), k = (rough + 1.0) * (rough + 1.0) / 8.0;
  float G = 1.0 / ((ndl * (1.0 - k) + k) * (ndv * (1.0 - k) + k)) * 0.25;
  vec3 F = f0 + (1.0 - f0) * pow(1.0 - max(dot(H, V), 0.0), 5.0);
  vec3 Fe = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - ndv, 5.0);
  /* Things close to the bench get less light from the room, most of all underneath. */
  float occ = mix(0.35 + 0.65 * smoothstep(0.0, 0.45, v_pos.z), 1.0, clamp(n.z, 0.0, 1.0)) * (0.72 + 0.28 * sh);
  vec3 amb = mix(vec3(0.10, 0.095, 0.125), vec3(0.46, 0.45, 0.52), n.z * 0.5 + 0.5);
  amb += vec3(0.16, 0.11, 0.3) * max(dot(n, normalize(vec3(-0.35, 0.85, 0.35))), 0.0) + vec3(0.2, 0.15, 0.1) * max(dot(n, normalize(vec3(0.85, -0.35, 0.3))), 0.0);
  vec3 keyCol = vec3(2.7, 2.58, 2.45);
  vec3 col = albedo * (1.0 - metal) * (amb * occ + keyCol * ndl * sh / 2.4);
  col += keyCol * ndl * sh * min(D * G, 14.0) * F;
  col += studio(reflect(-V, n), rough) * Fe * occ;
  col = mix(col, albedo * 1.6, emit);
  col += u_tint.rgb * u_tint.a * (0.18 + 0.9 * pow(1.0 - ndv, 2.0));
  float far = length(v_pos.xy - u_eye.xy * 0.0);
  col = mix(col, u_bg, smoothstep(u_fade * 0.55, u_fade, far));
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  vec2 q = gl_FragCoord.xy / u_res - 0.5;
  col *= 1.0 - dot(q, q) * 0.75;
  gl_FragColor = vec4(sqrt(max(col, 0.0)), 1.0);
}`;

export const SHADOW_VS = `
precision highp float;
attribute vec3 a_pos; uniform mat4 u_light; uniform mat4 u_model;
void main() { gl_Position = u_light * u_model * vec4(a_pos, 1.0); }`;
