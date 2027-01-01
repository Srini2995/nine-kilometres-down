import { DoubleSide, Group, InstancedBufferAttribute, Mesh, Vector3 } from "three";
import { load } from "./model";
import { ease, grid, mix, NOPUSH, random, relief, repeat, seabed, surface, threads, tubes, follow } from "./parts";
import { over, paint } from "./stage";
import type { Stop, Tick } from "./types";

/** The boat, from underneath. The line in the cup's lid goes up to it. */
export function surfaceStop(): Stop {
  const group = new Group();
  // Half a hull: full amidships, drawn to a point at the bow, with a keel.
  const hull = surface(grid(60, 40), /* glsl */ `${NOPUSH} vec3 shape(vec2 q, float id) {
      float s = clamp(q.x, 0.0, 1.0), a = (q.y - 0.5) * 3.14159, w = pow(sin(3.14159 * clamp(0.07 + 0.90 * pow(s, 0.80), 0.0, 1.0)), 0.55) * 0.40, d = 0.34 * pow(sin(3.14159 * clamp(0.16 + 0.80 * s, 0.0, 1.0)), 0.6);
      w *= smoothstep(0.0, 0.03, s); d *= smoothstep(0.0, 0.03, s); float k = pow(abs(cos(a)), 1.25), keel = 0.07 * exp(-a * a * 260.0) * smoothstep(0.0, 0.25, s); return vec3((s - 0.5) * 2.5, -d * k - keel + 0.03, sin(a) * w);
    }`, /* glsl */ `void main() {
      vec3 V = normalize(uCam - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; float plank = smoothstep(0.0, 0.10, abs(fract(vU.y * 15.0) - 0.5));
      vec3 k = mix(vec3(0.60, 0.085, 0.055), vec3(0.72, 0.75, 0.74), smoothstep(0.78, 0.84, abs(vU.y - 0.5) * 2.0)) * (0.55 + 0.45 * plank) * (0.85 + 0.3 * noise(vU.xy * vec2(30.0, 60.0)));
      vec3 c = k * (uHaze * 0.55 + uUp * 0.16 + uUp * 0.45 * caustic(vP.xz * 2.4)) + uHaze * 0.05; c += uUp * pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.10; o = vec4(mix(c, uHaze, 0.12), 1.0);
    }`);
  hull.scale.setScalar(0.56); hull.position.z = 9.55; group.add(hull);
  return { id: "surface", group, at: [0, 0], span: 0, lamp: 0, load: () => Promise.resolve(), step(t) { hull.rotation.set(Math.sin(t.time * 0.9) * 0.05, 0.42 + Math.sin(t.time * 0.23) * 0.05, Math.sin(t.time * 0.7) * 0.04); hull.position.y = 3.12 + Math.sin(t.time * 0.8) * 0.025; hull.position.x = t.narrow ? 0.50 : 1.0 * t.wide; hull.position.z = (t.narrow ? 15 : 12) - 2.38; } };
}

/** Giant kelp. Every blade bends away from the lamp as if it were a hand. */
export function kelp(few: boolean): Stop {
  const group = new Group(), r = random(4), stems = few ? 13 : 20, tall = 24, blades = few ? 58 : 84;
  // Two thick ones close by, the rest further and further back.
  const roots: [number, number][] = [[5.6, 3.2], [2.6, 1.4], [4.4, -0.8], [1.2, -3.0], [7.4, -2.2], [-6.6, 3.6]];
  for (let i = roots.length; i < stems; i++) { const far = ((i * 0.381) % 1) * 12; roots.push([((i * 0.618) % 1) * (15 + far * 0.8) - 1.2 - far * 0.9, -3.5 - far]); }
  const SWAY = /* glsl */ `
    vec3 stem(float s, vec2 root, float seed) {
      float y = s * ${tall.toFixed(1)}, t = uTime * 0.5, k = pow(s, 1.15);
      return vec3(root.x + (sin(t + seed * 6.0 + s * 4.0) * 0.85 + sin(t * 1.7 + seed * 11.0 + s * 9.0) * 0.24 + 0.9 * s) * k, y - 12.5, root.y + cos(t * 0.8 + seed * 9.0 + s * 3.5) * 0.5 * k);
    }
    vec3 push(vec3 w) { vec2 d = w.xy - uWake.xy; float k = exp(-dot(d, d) * 0.34) * smoothstep(-8.0, -1.0, w.z); return w + vec3(uWake.zw * 0.26 + normalize(d + 1e-3) * 0.75, 0.0) * k; }`;
  const at = new Float32Array(stems * blades * 4), how = new Float32Array(stems * blades * 4);
  for (let i = 0, n = 0; i < stems; i++) for (let j = 0; j < blades; j++, n++) {
    at.set([roots[i]![0], roots[i]![1], (j + r() * 0.9) / blades, i * 0.37 + 0.13], n * 4);
    how.set([j * 2.4 + r() * 1.9, 0.95 + r() * 1.05, 0.25 + r() * 0.80, r()], n * 4);
  }
  const leaf = repeat(grid(4, 14), { iAt: [at, 4], iHow: [how, 4] });
  const leaves = surface(leaf, /* glsl */ `${SWAY}
    vec3 pushed(vec3 w, vec2 q, float id) { return mix(w, push(w), 0.55 + 0.45 * q.y); }
    vec3 shape(vec2 q, float id) {
      float l = q.y, a = iHow.x + sin(uTime * 0.4 + iAt.w * 9.0) * 0.25, size = iHow.y * 1.55; vec3 c = stem(iAt.z, iAt.xy, iAt.w), out_ = vec3(cos(a), 0.0, sin(a) * 0.8), side = vec3(-sin(a) * 0.75, 0.62, cos(a) * 0.55);
      float wave = sin(l * 5.5 - uTime * 1.5 + iHow.w * 20.0) * 0.12 * l, x = q.x - 0.5, wide = l < 0.085 ? 0.012 + 0.066 * pow(sin(3.14159 * clamp(l / 0.085, 0.0, 1.0)), 0.6) : 0.25 * pow(sin(3.14159 * clamp((l - 0.085) * 0.99 + 0.035, 0.0, 1.0)), 0.62) * (1.0 - 0.30 * l);
      float ruffle = sin(l * 50.0 + iHow.w * 40.0) * 0.045 * abs(x) * 2.0 * smoothstep(0.08, 0.25, l);
      vec3 p = c + out_ * (l * size * 0.94 + 0.05) + vec3(0.0, (0.60 * l - iHow.z * l * l * 1.45) * size + wave, 0.0);
      return p + side * x * wide * 2.0 + vec3(0.0, 0.0, ruffle + x * x * 0.14) + side * wave * 0.4;
    }`, /* glsl */ `in vec4 vH;
    void main() {
      vec3 V = normalize(uCam - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; float x = abs(vU.x - 0.5) * 2.0, l = vU.y;
      float veins = noise(vec2(vU.x * 15.0, l * 5.0 + vH.w * 30.0)) * 0.55 + noise(vec2(vU.x * 42.0, l * 13.0)) * 0.3, tooth = step(0.90 + 0.10 * abs(sin(l * 130.0)), x); if (tooth > 0.5 && l > 0.12) discard;
      vec3 k = mix(vec3(0.42, 0.19, 0.008), vec3(1.0, 0.56, 0.030), veins + 0.30 * vH.w); k = mix(k, vec3(1.0, 0.76, 0.12), smoothstep(0.70, 1.0, x) * 0.6);
      float bulb = smoothstep(0.092, 0.080, l); k = mix(k, vec3(0.92, 0.56, 0.07), bulb);
      // Close to the surface some red light is still left, so brown weed glows gold with the sun behind it.
      vec3 sun = vec3(1.0, 0.90, 0.62) * exp(-uDepth * 0.035); float behind = pow(max(dot(-V, normalize(vec3(0.225, 0.81, -0.545))), 0.0), 1.2), facing = abs(dot(N, normalize(vec3(0.225, 0.81, -0.545))));
      float through_ = facing * (0.50 + 2.6 * behind) * (0.55 + 0.9 * caustic(vP.xz * 0.8 + vP.y * 0.4));
      vec3 c = lit(vP, N, V, k, 0.85, 0.3, 0.55) * 0.42 + k * sun * (0.16 + 1.25 * through_) * (bulb > 0.5 ? 1.35 : 1.0);
      // The water closes over the far plants, and hardly at all over the near ones.
      float d = length(vP - uCam); o = vec4(mix(c, through(c, vP), smoothstep(5.0, 17.0, d)), 1.0); return;
      o = vec4(through(c, vP), 1.0);
    }`, {}, {}, `in vec4 iAt, iHow; out vec4 vH;`);
  (leaves.material as { vertexShader: string }).vertexShader = (leaves.material as { vertexShader: string }).vertexShader.replace("vK = 0.0;", "vK = 0.0; vH = iHow;");
  const names = roots.map(([x, z], i) => `if (i == ${i}) return vec3(${x.toFixed(3)}, ${z.toFixed(3)}, ${(i * 0.37 + 0.13).toFixed(3)});`).join("\n");
  const stalks = tubes(stems, 70, 6, /* glsl */ `${SWAY} vec3 rootOf(int i) { ${names} return vec3(0.0); } vec3 curve(float s, float id) { vec3 k = rootOf(int(id + 0.5)); return stem(s, k.xy, k.z); } float thick(float s, float id) { return 0.060; } vec3 pushed(vec3 w, vec2 q, float id) { return mix(w, push(w), 0.55); }`,
    `void main() { vec3 V = normalize(uCam - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; vec3 k = vec3(0.60, 0.31, 0.03); vec3 c = lit(vP, N, V, k, 0.9, 0.3, 0.5) * 0.45 + k * vec3(1.0, 0.9, 0.62) * exp(-uDepth * 0.035) * (0.22 + 0.9 * max(N.y * 0.5 + N.x * 0.8, 0.0)); o = vec4(mix(c, through(c, vP), smoothstep(5.0, 17.0, length(vP - uCam))), 1.0); }`);
  group.add(stalks, leaves);
  let brushed = 0;
  return { id: "kelp", group, at: [0, 0], span: 0, lamp: 0, load: () => Promise.resolve(), step(t) {
    if (t.near < 0.3) return;
    const busy = Math.min(1, t.speed / 9);
    if (busy > 0.12) {
      brushed += t.dt * busy;
      if (Math.random() < t.dt * 55 * busy) t.bubbles.add(new Vector3(t.lamp.x + (Math.random() - 0.5) * 1.3, t.lamp.y + (Math.random() - 0.5) * 1.1, (Math.random() - 0.6) * 2).add(group.position), new Vector3((Math.random() - 0.5) * 1.2, 0.4, 0), 0.02 + 0.05 * Math.random() ** 2, t.time);
      if (brushed > 0.25) t.met();
    }
    t.sound?.brush(busy);
  }, touch(p, t) { for (let i = 0; i < 26; i++) t.bubbles.add(new Vector3((p?.x ?? 3) + (Math.random() - 0.5) * 2.2, (p?.y ?? 0) + (Math.random() - 0.5) * 1.6, (Math.random() - 0.6) * 2).add(group.position), new Vector3((Math.random() - 0.5) * 2, 1, 0), 0.02 + 0.06 * Math.random() ** 2, t.time); t.met(); } };
}

const PULSE = `float beat(float t) { t = fract(t); return smoothstep(0.0, 0.26, t) * smoothstep(1.0, 0.30, t); }`;

/** Once it has been touched the ring flares, and then keeps a faint glow for as long as you stay. */
const GREEN = `float live() { float age = uTime - uFlash; return age < 0.0 ? 0.0 : exp(-age * 0.55) + 0.30 * smoothstep(0.0, 1.0, age) * exp(-max(age - 25.0, 0.0) * 0.3); }`;

/** A hydromedusa as clear as glass, until it is bothered. */
class Crystal {
  readonly group = new Group();
  readonly flash = { value: -99 };
  constructor(private readonly seed: number, size: number) {
    const u = { uFlash: this.flash, uSeed: { value: seed } };
    const BELL = /* glsl */ `uniform float uSeed; ${PULSE}
      vec3 bell(float u, float a) { float c = beat(uTime * 0.42 + uSeed * 0.37 - 0.10 * u), th = min(u, 1.0) * 1.5708; float r = pow(sin(th), 0.92) * (1.0 - 0.20 * c * u), y = cos(th) * 0.58 * (1.0 + 0.24 * c) - 0.10 * c * u * u; return vec3(cos(a) * r, y, sin(a) * r); }`;
    const shell = (inner: boolean) => surface(grid(40, 72), `${BELL} ${NOPUSH} vec3 shape(vec2 q, float id) { float u = clamp(q.x, 0.0, 1.0); return bell(u, q.y * 6.28318531)${inner ? " * vec3(0.90, 0.62, 0.90) - vec3(0.0, 0.02, 0.0)" : ""}; }`, /* glsl */ `uniform float uFlash, uSeed; ${GREEN}
      void main() {
        vec3 V = normalize(uCam - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; float rim = pow(1.0 - abs(dot(N, V)), 2.4), u = vU.x, a = vU.y * 6.28318531, age = uTime - uFlash;
        float canal = pow(abs(cos(a * 32.0)), 26.0) * smoothstep(0.16, 0.34, u) * smoothstep(1.0, 0.93, u), edge = smoothstep(0.955, 0.99, u), stomach = smoothstep(0.26, 0.16, u);
        vec3 L = normalize(uLamp - vP), H = normalize(L + V); float shine = pow(max(dot(N, H), 0.0), 90.0) + pow(max(dot(N, normalize(V + vec3(0.3, 0.9, -0.1))), 0.0), 40.0) * uSunlit;
        float a0 = rim * 0.34 + 0.030${inner ? " + canal * 0.34 + stomach * 0.16" : ""} + edge * 0.35;
        vec3 c = (uUp * 1.9 + vec3(0.35) * uSunlit + lampColour(length(uLamp - vP)) * 0.55) * (0.55 + 0.9 * rim) + shine * (uUp * 2.2 + lampColour(length(uLamp - vP)) * 2.0);
        // Green fluorescent protein: a ring of a hundred tiny lights along the rim.
        float run = smoothstep(0.0, 0.25, age - 0.45 * abs(fract(a / 6.28318531 + uSeed) - 0.5)); float dots = 0.35 + 0.65 * pow(abs(cos(a * 50.0)), 4.0);
        vec3 green = vec3(0.045, 1.0, 0.24) * live() * run * (${inner ? "0.0" : "1.0"} * smoothstep(0.90, 0.985, u) * dots * 9.0 + 0.16 * u * u);
        o = vec4(through(c, vP) * a0 + green, a0);
      }`, u, { ...over });
    const out = shell(false), inn = shell(true);
    inn.renderOrder = 3; out.renderOrder = 4;
    // Tentacles of every length, each drifting its own way. Short ones are drawn up, long ones are fishing.
    const arms = threads(76, 40, /* glsl */ `${BELL} vec3 curve(float s, float id) {
        float h = hash1(id * 3.1 + uSeed), a = (id + 0.7 * hash1(id + 5.0)) / 76.0 * 6.28318531, l = mix(0.35, 3.3, h * h * (1.3 - 0.3 * h)); vec3 e = bell(0.985, a), d = vec3(cos(a), 0.0, sin(a)); float lag = beat(uTime * 0.42 + uSeed * 0.37 - 0.10 - s * 0.45), t = uTime * 0.55;
        e += d * (0.16 * s * (1.0 - 1.9 * s) + 0.10 * (lag - 0.4) * s); e.y -= l * (s - 0.10 * s * s);
        return e + s * vec3(sin(s * l * 1.7 - t + uSeed * 4.0), 0.0, cos(s * l * 1.4 - t * 0.9 + uSeed * 7.0)) * 0.20 + s * vec3(sin(s * l * 4.1 - t * 1.6 + id * 1.3), 0.0, cos(s * l * 3.7 - t * 1.5 + id * 2.1)) * 0.075; } float thick(float s, float id) { return 0.0068 * (1.0 - 0.7 * s) + 0.010 * exp(-s * 40.0); }`,
      `uniform float uFlash; ${GREEN} void main() { float a = 0.30 * vK * pow(1.0 - vU.y, 0.8); vec3 c = uUp * 1.8 + vec3(0.25) * uSunlit + lampColour(length(uLamp - vP)) * 0.6; o = vec4(through(c, vP) * a + vec3(0.06, 1.0, 0.30) * live() * exp(-vU.y * 12.0) * 0.8 * vK, a); }`, u);
    this.group.add(inn, out, arms);
    this.group.scale.setScalar(size);
  }
  drift(time: number, home: Vector3) { const s = this.seed; this.group.position.set(home.x + Math.sin(time * 0.11 + s * 5) * 0.35, home.y + Math.sin(time * 0.17 + s * 3) * 0.3, home.z); this.group.rotation.set(0.28 + Math.sin(time * 0.13 + s) * 0.16, s, Math.sin(time * 0.1 + s * 2) * 0.28); }
}

export function crystal(): Stop {
  const group = new Group(), homes = [[0, 0.3, 0, 1.55], [2.3, 2.1, -3.2, 0.9], [-2.5, -1.9, -2.6, 0.8], [3.3, -1.9, -5.0, 1.0], [-3.4, 2.5, -6.0, 1.0], [0.6, 4.0, -7.5, 1.1], [5.6, 0.6, -8.5, 1.1]].map(([x, y, z, s], i) => ({ at: new Vector3(x, y, z), jelly: new Crystal(i * 1.7 + 0.4, s!) }));
  homes.forEach((h) => group.add(h.jelly.group));
  const ring = (i: number, t: Tick, wait = 0) => { homes[i]!.jelly.flash.value = t.time + wait; };
  return { id: "crystal", group, at: [3.2, 0.5], span: 5.4, lamp: 0.25, load: () => Promise.resolve(), step(t) { homes.forEach((h) => h.jelly.drift(t.time, h.at)); },
    touch(p, t) {
      let best = 0, far = Infinity;
      homes.forEach((h, i) => { const d = p ? Math.hypot(h.jelly.group.position.x - p.x, h.jelly.group.position.y - p.y) : i; if (d < far) { far = d; best = i; } });
      if (far > 2.6) return;
      ring(best, t); homes.forEach((_, i) => { if (i !== best) ring(i, t, 0.5 + i * 0.22); });
      t.sound?.chime(0); t.met();
    } };
}

/** Thousands of sardines turning as one. */
export function sardines(few: boolean): Stop {
  const group = new Group();
  const count = few ? 1300 : 3200;
  return { id: "sardines", group, at: [2.6, 0], span: 9.5, lamp: 0.1, async load() {
    const m = await load("sardine"), r = random(12), a = new Float32Array(count * 4), b = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) { a.set([r() * Math.PI * 2, Math.sqrt(r()), (r() - 0.5), r()], i * 4); b.set([0.75 + r() * 0.5, r() * 9, r(), 0.72 + r() * 0.4], i * 4); }
    const g = repeat(m.geometry, { iA: [a, 4], iB: [b, 4] });
    const mesh = new Mesh(g, paint(/* glsl */ `in vec3 position; in vec4 normal, aSkin, aMore; in vec4 iA, iB; uniform vec3 uLow, uSize; out vec3 vP, vN, vSkin; out float vG;
      // A rolling ring: the shape a shoal takes when something is hunting it.
      vec3 path(float t) {
        float turn = iA.x + t * 0.62 * iB.x / (0.55 + 0.5 * iA.y), breathe = 1.0 + 0.10 * sin(t * 0.5 + iA.x * 2.0), R = (1.5 + 2.3 * iA.y) * breathe;
        vec3 p = vec3(cos(turn) * R * 1.28, iA.z * (1.9 + 1.5 * sin(turn + t * 0.13)) + 0.75 * sin(turn * 2.0 + t * 0.31), sin(turn) * R * 0.85 - 1.5);
        p += 0.22 * vec3(sin(t * 1.3 + iB.y), cos(t * 1.1 + iB.y * 1.7), sin(t * 0.9 + iB.y * 2.3));
        vec3 w = (modelMatrix * vec4(p, 1.0)).xyz; vec2 d = w.xy - uWake.xy; float k = exp(-dot(d, d) * 0.30); p.xy += normalize(d + vec2(1e-3, 2e-3)) * k * 2.3 + uWake.zw * 0.10 * k; p.z -= k * (iA.w - 0.5) * 2.6;
        return p;
      }
      void main() {
        vec3 q = (position * uSize + uLow) * iB.w * 0.62, n = normal.xyz; float s = 0.5 - q.x, w = uTime * 9.0 * iB.x + iB.y; float dz = sin(s * 6.5 - w) * 0.055 * s; q.z += dz; n = normalize(n + vec3(cos(s * 6.5 - w) * 0.30 * s * n.z, 0.0, 0.0));
        vec3 c = path(uTime), f = normalize(path(uTime + 0.06) - c), z = normalize(cross(f, vec3(0.0, 1.0, 0.0))), y = cross(z, f); float roll = sin(uTime * 0.7 + iA.x * 3.0) * 0.30; vec3 y2 = y * cos(roll) + z * sin(roll), z2 = z * cos(roll) - y * sin(roll);
        vec4 W = modelMatrix * vec4(c + f * q.x + y2 * q.y + z2 * q.z, 1.0); vP = W.xyz; vN = mat3(modelMatrix) * (f * n.x + y2 * n.y + z2 * n.z); vSkin = aSkin.rgb * aSkin.rgb; vG = aMore.z * 255.0 > 100.0 ? 1.0 : 0.0; gl_Position = projectionMatrix * viewMatrix * W;
      }`, /* glsl */ `in vec3 vP, vN, vSkin; in float vG;
      void main() {
        vec3 V = normalize(uCam - vP), N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 c = lit(vP, N, V, vSkin * 0.8, 1.0, 0.1, 0.9);
        vec3 R = reflect(-V, N); c += vG * (veil(R) * 0.55 + uUp * (pow(max(dot(R, normalize(vec3(0.3, 0.9, -0.32))), 0.0), 9.0) * 2.6) + lampColour(length(uLamp - vP)) * pow(max(dot(R, normalize(uLamp - vP)), 0.0), 14.0) * 1.3) * smoothstep(0.05, 0.3, vSkin.r);
        o = vec4(through(c, vP), 1.0);
      }`, { uLow: { value: m.low }, uSize: { value: m.size } }, { side: DoubleSide }));
    mesh.frustumCulled = false; group.add(mesh);
  }, step(t) { if (t.near > 0.5 && t.speed > 2.5) { t.met(); t.sound?.brush(Math.min(1, t.speed / 14)); } }, touch(_, t) { t.met(); } };
}

/** The side of an underwater mountain. It is grey until your lamp finds the crust that grows on it. */
export function ledge(few: boolean): Stop {
  const group = new Group(), seen = { value: 0 }, hill = relief(random(8));
  // How far the cliff stands out at each point. It has steps in it, and falls away into the dark on the left.
  const cliff = (x: number, v: number) => { const y = -v, n = hill(x * 0.30 + 11, v * 0.30 + 11), step = y * 0.42 + 0.9 * n, f = step - Math.floor(step); return -3.0 + 2.1 * n + 1.15 * (ease(0, 0.16, f) - f) + 0.95 * hill(x * 0.75 + 3, v * 0.9 + 3) + 0.42 * hill(x * 2.0, v * 2.2) + 0.15 * hill(x * 5.2 + 9, v * 5.6) - 0.50 * Math.max(-0.4 - x - 0.25 * y, 0) ** 1.5 + 0.10 * Math.max(x - 2, 0); };
  const wall = seabed(cliff, 30, 10, -10, few ? 130 : 230, few ? 100 : 170, /* glsl */ `void main() {
      vec3 V = normalize(uCam - vP), N = normalize(vN); vec4 g = stone(vQ * 1.7), fine = stone(vQ * 6.5 + 4.0); vec3 lean = g.yzw * 0.62 + fine.yzw * 0.22; lean = vec3(lean.x, -lean.z, lean.y); N = normalize(N - 0.72 * (lean - dot(lean, N) * N));
      vec3 k = mix(vec3(0.050, 0.047, 0.045), vec3(0.20, 0.185, 0.165), g.x) * (0.6 + 0.8 * fine.x); // bare rock
      float spread = fbm(vQ.xz * 0.95 + vec2(4.0, 9.0)) + 0.26 * (g.x - 0.5) + 0.12 * N.y, crust = smoothstep(0.43, 0.475, spread), lip = crust * smoothstep(0.54, 0.475, spread);
      vec3 alga = mix(vec3(0.26, 0.006, 0.022), vec3(0.56, 0.050, 0.075), fine.x * 1.1 + 0.15 * g.x); alga = mix(alga, vec3(0.74, 0.27, 0.27), lip * 0.55 * smoothstep(0.35, 0.65, fine.x)); // paler where it is growing
      k = mix(k, alga, crust); o = vec4(through(lit(vP, N, V, k, 0.30 + 1.0 * clamp(g.x, 0.0, 0.7), 0.05 * crust, 0.22 + 0.25 * crust), vP), 1.0); }`);
  wall.rotation.x = Math.PI / 2; wall.position.x = 1.5; group.add(wall);
  return { id: "ledge", group, solo: [0, 0, 1], at: [3.1, 0], span: 9.0, lamp: 1.05, load: () => Promise.resolve(), step(t) { if (t.near > 0.6) { const d = Math.hypot(t.lamp.x, t.lamp.y); seen.value = follow(seen.value, d < 3.8 ? 1 : 0, 0.8, t.dt); if (seen.value > 0.72 && t.speed > 0.4) t.met(); } }, touch(_, t) { t.met(); } };
}
export { InstancedBufferAttribute, mix };
