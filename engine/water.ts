import { Color, Matrix4, Vector2, Vector3, Vector4, type IUniform } from "three";

/**
 * Light in the sea, shared by everything that gets drawn.
 *
 * Clear ocean water dims light tenfold every 75 metres, and takes red first. The eye adapts, so what you see falls
 * off far more slowly than the light itself; ADAPT is that adaptation.
 */
const LOSS = [0.34, 0.052, 0.0307] as const;
const ADAPT = 0.22;

/** What is left of sunlight at a depth in metres, as the adapted eye sees it: red, green, blue. */
export function daylight(depth: number): [number, number, number] {
  return LOSS.map((k) => Math.exp(-k * Math.max(0, depth) * ADAPT)) as [number, number, number];
}

/** Uniforms every material points at, so each only needs setting once a frame. */
export const sea = {
  uTime: { value: 0 },
  uDepth: { value: 0 },
  uCam: { value: new Vector3() },
  uSurface: { value: 0 },                       // world height of the surface
  uUp: { value: new Color() },
  uHaze: { value: new Color() },
  uDown: { value: new Color() },
  uFog: { value: 0.035 },
  uSunlit: { value: 0 },                        // how sharply the sun still draws shadows and ripples
  uLamp: { value: new Vector3(0, 0, 3) },
  uLampOn: { value: 0 },
  uTouch: { value: new Vector4(0, 0, 0, 0) },   // the pointer in the plane of the animals, and how fast it moves
  uSpark: { value: new Vector4(0, 0, 0, 0) },   // living light: where it is, and how bright
  uFlood: { value: 0 },                         // the submarine's floodlights
  uSparkHue: { value: new Color(0.1, 0.45, 1) },
  uWake: { value: new Vector4(0, 0, 0, 0) },    // the pointer a moment later, and which way the water is moving
  uRes: { value: new Vector2(1, 1) },
  uUnproject: { value: new Matrix4() },
} satisfies Record<string, IUniform>;

export function setDepth(depth: number) {
  const [r, g, b] = daylight(depth), near = Math.exp(-depth / 60);
  sea.uDepth.value = depth;
  sea.uUp.value.setRGB(r * 0.74, g * 1.50, b * 1.72);
  sea.uHaze.value.setRGB(r * 0.075, g * 0.50, b * 0.80).multiplyScalar(0.45 + 0.75 * near);
  sea.uDown.value.setRGB(r * 0.012, g * 0.15, b * 0.38).multiplyScalar(0.35 + 0.95 * near);
  sea.uSunlit.value = Math.exp(-depth / 28);
}

/** See safe() in stage.ts. */
export const SAFE = /* glsl */ `precision highp float; precision highp int;
float pw(float x, float y) { return pow(max(x, 1e-12), y); }
vec3 pw(vec3 x, vec3 y) { return pow(max(x, vec3(1e-12)), y); }
/** A number times itself. Unlike pow(x, 2.0), this is right below zero too. */
float sq(float x) { return x * x; }
vec2 unit(vec2 v) { float d = dot(v, v); return d > 1e-24 ? v * inversesqrt(d) : vec2(0.0, 1.0); }
vec3 unit(vec3 v) { float d = dot(v, v); return d > 1e-24 ? v * inversesqrt(d) : vec3(0.0, 1.0, 0.0); }
`;
export const WATER = /* glsl */ `
uniform float uTime, uDepth, uSurface, uFog, uSunlit, uLampOn, uFlood;
uniform vec3 uCam, uUp, uHaze, uDown, uLamp;
uniform vec4 uTouch, uSpark, uWake;
uniform vec3 uSparkHue;
uniform vec2 uRes;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// Noise in three dimensions, with its slope: x is the height, yzw the way it rises.
float hash3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec4 slope(vec3 x) {
  vec3 i = floor(x), w = fract(x), u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0), du = 30.0 * w * w * (w * (w - 2.0) + 1.0);
  float a = hash3(i), b = hash3(i + vec3(1, 0, 0)), c = hash3(i + vec3(0, 1, 0)), d = hash3(i + vec3(1, 1, 0)), e = hash3(i + vec3(0, 0, 1)), f = hash3(i + vec3(1, 0, 1)), g = hash3(i + vec3(0, 1, 1)), h = hash3(i + vec3(1, 1, 1));
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = -a + b + c - d + e - f - g + h;
  return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z, du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y));
}
/** The grain of stone: how high it stands, and which way it leans. */
vec4 stone(vec3 p) { vec4 s = vec4(0.0); float a = 0.5, f = 1.0; for (int i = 0; i < 5; i++) { vec4 n = slope(p * f + float(i) * 17.0); s.x += a * n.x; s.yzw += a * f * n.yzw; a *= 0.47; f *= 2.07; } return s; }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }

// Water in a direction: bright above, dark below.
vec3 veil(vec3 d) {
  float y = d.y;
  return mix(uHaze, y > 0.0 ? uUp : uDown, pow(abs(y), y > 0.0 ? 1.5 : 0.75) * (y > 0.0 ? 0.9 : 1.0));
}
// Ripples of sunlight, as on the floor of a pool.
float caustic(vec2 p) {
  p *= 1.25; float t = uTime * 0.55, c = 0.0; vec2 q = p;
  for (int i = 0; i < 4; i++) { float k = t * (1.0 - 0.27 * float(i)); q = p + vec2(cos(k - q.x) + sin(k + q.y), sin(k - q.y) + cos(k + q.x)); vec2 w = vec2(sin(q.x + k), cos(q.y + k)); w = mix(vec2(-1.0), vec2(1.0), step(0.0, w)) * max(abs(w), 0.004); c += 1.0 / max(length(p * 0.22 / w + 0.35), 0.02); }
  return pow(clamp(c * 0.22, 0.0, 1.6), 3.0);
}
vec3 lampColour(float d) { return vec3(1.0, 0.91, 0.78) * uLampOn * 5.2 / (1.0 + d * d * 0.30) * exp(-d * vec3(0.085, 0.022, 0.016)); }

/** Light on a soft body in water. thin: how much light leaks through the flesh. */
vec3 lit(vec3 P, vec3 N, vec3 V, vec3 albedo, float ao, float thin, float gloss) {
  float up = N.y * 0.5 + 0.5;
  vec3 sky = mix(uDown * 1.3 + uHaze * 0.25, uUp, up * up);
  vec3 c = albedo * sky * ao;
  float sunny = max(N.y * 0.8 + N.x * 0.25, 0.0);
  c += albedo * uUp * uSunlit * (sunny * (0.5 + 1.5 * caustic(P.xz * 0.7 + P.y * 0.35)) + 0.55 * thin * max(-N.y * 0.3 + 0.5, 0.0));
  vec3 L = uLamp - P; float d = max(length(L), 1e-3); L /= d;
  float nl = dot(N, L), soft = mix(0.12, 0.60, thin);
  float face = pow(clamp((nl + soft) / (1.0 + soft), 0.0, 1.0), mix(1.15, 1.6, thin));
  vec3 lamp = lampColour(d);
  c += albedo * lamp * (face * mix(ao, 1.0, 0.35) + thin * 0.42 * pow(clamp(dot(-V, L) * 0.5 + 0.5, 0.0, 1.0), 3.0));
  vec3 H = normalize(L + V);
  float tight = mix(6.0, 260.0, gloss * gloss), f = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  c += lamp * gloss * (tight + 8.0) / 46.0 * pow(max(dot(N, H), 0.0), tight) * step(0.0, nl) * (0.05 + 0.55 * f) * ao;
  c += sky * gloss * f * 0.55 * ao;
  #ifndef DIM // things that make light are not lit up by their own
  vec3 S = uSpark.xyz - P; float sd = max(length(S), 1e-3); S /= sd;
  c += (albedo * 0.85 + 0.06) * uSparkHue * uSpark.w / (1.0 + sd * sd * 0.55) * pow(clamp((dot(N, S) + 0.3) / 1.3, 0.0, 1.0), 1.2);
  #endif
  if (uFlood > 0.001) { vec3 F = uCam + vec3(0.0, 3.2, 1.0) - P; float fd = max(length(F), 1e-3); F /= fd; c += albedo * uFlood * (0.16 * ao + 0.95 * max(dot(N, F), 0.0) * mix(ao, 1.0, 0.3) + 0.14 * thin) * 1.55 * exp(-max(fd - 7.0, 0.0) * vec3(0.150, 0.066, 0.058)); }
  return c;
}
/** The water between you and something. */
vec3 through(vec3 c, vec3 P) {
  vec3 r = P - uCam; float d = max(length(r), 1e-3);
  return mix(veil(r / d), c * exp(-d * uFog * vec3(0.55, 0.12, 0.05) * step(uDepth, 250.0)), exp(-d * uFog));
}
`;
