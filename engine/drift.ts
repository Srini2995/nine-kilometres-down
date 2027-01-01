import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, Points, Vector3 } from "three";
import { glow, over, paint, screen } from "./stage";

/** The water itself: the surface seen from below, shafts of sun, and the dark. */
export function background() {
  const m = new Mesh(screen(), paint(
    `in vec3 position; out vec3 vD; uniform mat4 uUnproject; void main() { gl_Position = vec4(position.xy, 1.0, 1.0); vec4 a = uUnproject * vec4(position.xy, 1.0, 1.0); vD = a.xyz / a.w - uCam; }`,
    /* glsl */ `in vec3 vD;
    const vec3 SUN = vec3(0.30, 0.62, -0.73), BEAM = vec3(0.225, 0.81, -0.545); // above the water, and bent by it
    float wave(vec2 p) {
      float h = 0.0, a = 0.5, t = uTime * 0.8; mat2 r = mat2(0.80, 0.60, -0.60, 0.80);
      for (int i = 0; i < 5; i++) { p = r * p; h += a * (sin(p.x * 1.15 + t) * cos(p.y * 0.85 - t * 0.7) + 0.5 * noise(p * 1.4 + t * 0.35)); p *= 1.83; a *= 0.48; t *= 1.17; }
      return h;
    }
    void main() {
      vec3 d = normalize(vD); vec3 c = veil(d); float up = uSurface - uCam.y;
      if (uDepth < 190.0) {
        vec3 S = normalize(BEAM); float shallow = exp(-uDepth * 0.022);
        if (d.y > 0.015 && up > 0.0 && up < 46.0) {
          float t = up / d.y; vec2 p = uCam.xz + d.xz * t, e = vec2(0.05 + t * 0.006, 0.0); float h = wave(p * 0.62), flat_ = exp(-t * 0.030);
          vec3 n = normalize(vec3(-(wave((p + e.xy) * 0.62) - h) / e.x * 0.50 * flat_, -1.0, -(wave((p + e.yx) * 0.62) - h) / e.x * 0.50 * flat_));
          vec3 r = refract(d, n, 1.333); vec3 w = reflect(d, n); w.y = -abs(w.y);
          float ci = max(dot(d, -n), 0.0), k2 = 1.0 - 1.777 * (1.0 - ci * ci), f = k2 <= 0.0 ? 1.0 : 0.02 + 0.98 * pow(1.0 - sqrt(k2), 3.0);
          float sun = max(dot(r, normalize(SUN)), 0.0); vec3 sky = mix(vec3(0.46, 1.16, 1.40), vec3(0.13, 0.66, 1.30), clamp(r.y, 0.0, 1.0)) * 1.30 + vec3(1.0, 0.97, 0.86) * (pow(sun, 380.0) * 46.0 + pow(sun, 22.0) * 1.6);
          vec3 s = dot(r, r) < 0.01 ? veil(w) * 0.95 : mix(sky, veil(w), f);
          c = mix(c, s, exp(-t * 0.050) * smoothstep(0.015, 0.10, d.y));
        }
        // Shafts of light, fanning out from where the sun is.
        vec3 a = normalize(cross(S, vec3(0.0, 0.0, 1.0))), b = cross(S, a); float along = dot(d, S);
        float ang = atan(dot(d, a), dot(d, b)), off = acos(clamp(along, -1.0, 1.0));
        float ray = noise(vec2(ang * 9.0, uTime * 0.16)) * noise(vec2(ang * 23.0 + 7.0, uTime * 0.25 + 3.0)) + 0.35 * noise(vec2(ang * 51.0, uTime * 0.4));
        c += uUp * ray * ray * 1.15 * shallow * exp(-off * 1.1) * smoothstep(-0.9, 0.5, d.y + 0.35);
      }
      o = vec4(c, 1.0);
    }`, {}, { depthTest: false, depthWrite: false }));
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

/** Marine snow: specks that fall for weeks. They stay put in the water while you sink past them. */
export function snow(count: number) {
  const g = new BufferGeometry(), p = new Float32Array(count * 3), s = new Float32Array(count);
  for (let i = 0; i < count; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); s[i] = Math.random(); }
  g.setAttribute("position", new BufferAttribute(p, 3)); g.setAttribute("aSeed", new BufferAttribute(s, 1));
  const m = new Points(g, paint(/* glsl */ `in vec3 position; in float aSeed; out vec3 vC; out float vA, vSoft;
    void main() {
      vec3 box = vec3(26.0, 18.0, 22.0), q = position * box; q.y -= uTime * (0.05 + 0.10 * aSeed); q.x += sin(uTime * 0.13 + aSeed * 40.0) * 0.4; q.z += cos(uTime * 0.11 + aSeed * 23.0) * 0.4;
      vec3 c0 = uCam + vec3(0.0, 0.0, -9.5); vec3 p = mod(q - c0 + box * 0.5, box) - box * 0.5 + c0;
      vec2 w = p.xy - uWake.xy; p.xy += uWake.zw * 0.10 * exp(-dot(w, w) * 0.5);
      vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; float d = -v.z;
      float size = (0.010 + 0.026 * pow(aSeed, 5.0)) * projectionMatrix[1][1] * uRes.y / d * 0.5, near = smoothstep(4.5, 1.2, d);
      size *= 1.0 + near * 2.5; vSoft = near; gl_PointSize = clamp(size * 2.0, 1.6, 90.0);
      float k = length(p - uLamp); vC = lampColour(k) * 0.55 + (uUp * 0.30 + uHaze * 0.3) * exp(-uDepth / 500.0) + uSparkHue * uSpark.w * 0.10 / (1.0 + dot(p - uSpark.xyz, p - uSpark.xyz));
      vA = exp(-d * uFog * 1.4) * min(1.0, size * size / 1.2) * mix(0.9, 0.030, near) * (1.0 - near * step(aSeed, 0.9)) * smoothstep(0.5, 1.4, d);
    }`, `in vec3 vC; in float vA, vSoft; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = mix(exp(-r * r * 3.2), smoothstep(1.0, 0.86, r) * (0.7 + 0.5 * r), vSoft) * vA; o = vec4(vC * a, 0.0); }`, {}, { ...glow, depthTest: true }));
  m.frustumCulled = false; m.renderOrder = 6;
  return m;
}

/** A pool of short-lived specks: bubbles that rise, sparks of living light, or smoke. */
export class Puffs {
  readonly mesh: Points;
  private next = 0;
  private readonly a; private readonly b; private readonly c;
  constructor(private readonly count: number, kind: "bubble" | "spark" | "smoke") {
    const g = new BufferGeometry();
    this.a = new BufferAttribute(new Float32Array(count * 4).fill(-99), 4); this.b = new BufferAttribute(new Float32Array(count * 4), 4); this.c = new BufferAttribute(new Float32Array(count * 3), 3);
    for (const x of [this.a, this.b, this.c]) x.setUsage(DynamicDrawUsage);
    g.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute("aBorn", this.a); g.setAttribute("aMove", this.b); g.setAttribute("aHue", this.c);
    const move = { bubble: `p += aMove.xyz * (1.0 - exp(-age * 2.0)) * 0.5; p.y += age * (0.9 + 0.5 * seed) * (0.7 + 6.0 * aMove.w); p.x += sin(age * 6.0 + seed * 20.0) * 0.05;`, spark: `p += aMove.xyz * (1.0 - exp(-age * 2.4)) * 0.42;`, smoke: `p += aMove.xyz * age; p.x += (noise(vec2(age * 0.9 + seed * 9.0, seed * 30.0)) - 0.5) * age * 0.55; p.z += (noise(vec2(seed * 50.0, age * 0.9)) - 0.5) * age * 0.5;` }[kind];
    const life = { bubble: "5.0", spark: "1.7", smoke: "6.5" }[kind];
    const look = {
      bubble: `vec3 n = vec3(q, sqrt(max(1.0 - r2, 0.0))); float rim = pow(r2, 2.5); vec3 c = uUp * (rim * 0.75 + 0.06) + (uUp * 1.6 + lampColour(vK)) * smoothstep(0.90, 1.0, dot(n, normalize(vec3(-0.4, 0.6, 0.7)))); o = vec4(c, rim * 0.25 + 0.03) * vA;`,
      spark: `o = vec4(vHue * (exp(-r2 * 26.0) * 7.0 + exp(-r2 * 4.5) * 0.55) * vA, 0.0);`,
      smoke: `float n = fbm(q * 1.7 + vSeed * 31.0); float a = smoothstep(1.0, 0.0, r2 + (n - 0.5) * 0.9) * vA; vec3 c = vHue * (uHaze * 0.3 + lampColour(vK) * (0.25 + 0.9 * n) * (0.7 + 0.5 * q.y)); o = vec4(c * a, a);`,
    }[kind];
    this.mesh = new Points(g, paint(/* glsl */ `in vec4 aBorn, aMove; in vec3 aHue; out vec3 vHue; out float vA, vK, vSeed;
      void main() {
        float age = uTime - aBorn.w, seed = hash1(float(gl_VertexID)), life = ${life}; vec3 p = aBorn.xyz; ${move}
        vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; float k = age / life, size = aMove.w * ${kind === "smoke" ? "(0.5 + age * 0.55)" : "1.0"};
        gl_PointSize = clamp(size * projectionMatrix[1][1] * uRes.y / -v.z, 1.0, 420.0); vHue = aHue; vK = length(p - uLamp); vSeed = seed;
        vA = k < 0.0 || k > 1.0 ? 0.0 : ${kind === "spark" ? "smoothstep(0.0, 0.05, k) * pow(1.0 - k, 2.2)" : kind === "smoke" ? "smoothstep(0.0, 0.08, k) * (1.0 - k) * 0.85" : "smoothstep(0.0, 0.04, k) * smoothstep(1.0, 0.8, k)"} * exp(v.z * uFog * 0.7);
        if (vA <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`, `in vec3 vHue; in float vA, vK, vSeed; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; q.y = -q.y; float r2 = dot(q, q); if (r2 > 1.0) discard; ${look} }`, {}, kind === "spark" ? { ...glow } : { ...over }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = kind === "smoke" ? 2 : 7;
  }
  add(at: Vector3, move: Vector3, size: number, time: number, hue: [number, number, number] = [1, 1, 1]) {
    const i = this.next; this.next = (i + 1) % this.count;
    this.a.setXYZW(i, at.x, at.y, at.z, time); this.b.setXYZW(i, move.x, move.y, move.z, size); this.c.setXYZ(i, ...hue);
    for (const [x, n] of [[this.a, 4], [this.b, 4], [this.c, 3]] as const) { x.addUpdateRange(i * n, n); x.needsUpdate = true; }
  }
  /** After each frame has been sent to the graphics card. */
  sent() { for (const x of [this.a, this.b, this.c]) x.clearUpdateRanges(); }
}
