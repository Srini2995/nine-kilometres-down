import { BufferAttribute, DoubleSide, Group, InstancedBufferAttribute, Mesh, Vector3 } from "three";
import { Creature, load, SWIM } from "./model";
import { ease, fibres, follow, grid, mix, NOPUSH, random, repeat, surface, threads, tubes } from "./parts";
import { over, paint } from "./stage";
import type { Puffs } from "./drift";
import type { Stop, Tick } from "./types";
import { sea } from "./water";

const LIGHTS: [number, number, number][] = [[0.04, 0.42, 1], [0.05, 0.62, 0.95], [0.06, 0.85, 0.62], [0.10, 0.30, 1]];

/** No lamp at all. Anything you brush against answers with its own light. */
export function living(): Stop {
  const group = new Group(); let lit = 0, last = new Vector3();
  // A siphonophore: a chain of hundreds of bodies that share one life, strung out in a spiral.
  const SPIRAL = `vec3 curve(float s, float id) { float a = s * 13.5 - 0.6 + 0.07 * uTime, r = 0.5 + 4.1 * s; return vec3(cos(a) * r * 1.1, sin(a) * r * 0.74 + 0.28 * sin(s * 20.0 + uTime * 0.5), sin(a * 0.5) * 1.6 - 1.6); } float thick(float s, float id) { return 0.024; }`;
  const FIRE = `uniform vec3 uHit; float fire(float s) { float age = uTime - uHit.z, d = abs(s - uHit.x) - age * 0.34; return (exp(-d * d * 900.0) * 2.4 + (d < 0.0 ? exp(d * 7.0) * 0.55 : 0.0)) * step(0.0, age) * exp(-age * 0.30) + 0.030 + 0.10 * pow(0.5 + 0.5 * sin(s * 30.0 - uTime * 0.9), 10.0); }`;
  const hit = { value: new Vector3(0.1, 0, -99) };
  group.add(threads(1, 420, SPIRAL, `${FIRE} void main() { o = vec4(vec3(0.05, 0.42, 1.0) * fire(vU.y) * 1.6 * vK, 0.0); }`, { uHit: hit }));
  group.add(threads(460, 9, `${SPIRAL.replace("vec3 curve(", "vec3 stem(").replace("float thick(float s, float id) { return 0.024; }", "")} vec3 curve(float s, float id) { float k = (id + 0.5) / 460.0; vec3 p = stem(k, 0.0); return p + vec3(sin(id * 1.7) * 0.16 * s, -s * (0.22 + 0.42 * hash1(id)) , cos(id * 2.9) * 0.18 * s) + 0.03 * s * sin(uTime + id); } float thick(float s, float id) { return 0.036 * sin(3.1416 * clamp(s * 0.9 + 0.08, 0.0, 1.0)); }`, `${FIRE} void main() { float k = (vU.z + 0.5) / 460.0; o = vec4(mix(vec3(0.05, 0.50, 1.0), vec3(0.10, 0.95, 0.75), hash1(vU.z)) * fire(k) * 1.3 * vK * smoothstep(0.5, 0.1, abs(vU.x - 0.5)), 0.0); }`, { uHit: hit }));
  const burst = (p: Vector3, n: number, wide: number, t: Tick) => { for (let i = 0; i < n; i++) { const d = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(wide); t.sparks.add(p.clone().add(group.position).add(d.clone().multiplyScalar(0.5)), d, 0.10 + 0.22 * Math.random() ** 3, t.time + Math.random() * 0.25, LIGHTS[Math.floor(Math.random() * 4)]); } };
  return { id: "living", group, at: [3.0, 0.1], span: 8.4, lamp: 0, load: () => Promise.resolve(), step(t) {
    if (t.near < 0.35) return;
    const moved = last.distanceTo(t.lamp); last = t.lamp.clone();
    if (t.speed > 0.5 && moved > 0.01) { const n = Math.min(9, t.dt * 60 * Math.min(1.6, t.speed * 0.16)); for (let i = 0; i < n; i++) if (Math.random() < n - i) burst(t.lamp.clone().add(new Vector3((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9, (Math.random() - 0.3) * 2.4)), 1, 0.9, t); lit += t.dt; if (lit > 0.5) t.met(); }
    if (t.time - hit.value.z > 6) { const r = Math.hypot(t.lamp.x / 1.1, t.lamp.y / 0.74); if (t.speed > 1 && r < 4.8) { hit.value.set(Math.max(0.03, Math.min(0.97, (r - 0.5) / 4.1)), 0, t.time); t.sound?.chime(2); } }
    sea.uSpark.value.set(t.lamp.x + group.position.x, t.lamp.y + group.position.y, 1.4, Math.min(1.1, t.speed * 0.16) * t.near); sea.uSparkHue.value.setRGB(0.05, 0.5, 1);
  }, touch(p, t) { burst(p ?? new Vector3(1, 0, 0), 90, 4.2, t); hit.value.set(0.3, 0, t.time); t.sound?.chime(2); t.met(); } };
}

/** A small light in the dark. Then you see what is holding it. */
export function angler(): Stop {
  const group = new Group(), fish = new Group(), swim = { value: { x: 0.16, y: 1.5, z: 0, w: 0.7 } }, rod = { value: new Vector3() }; group.add(fish); let caught = 0, face = -2.6, snap = -99;
  const LURE = new Vector3();
  return { id: "angler", group, at: [3.5, -0.3], span: 6.0, lamp: 0.30, async load() {
    fish.add(new Creature(await load("angler"), { deform: SWIM, uniforms: { uSwim: swim }, soft: 0.8, rays: 9, glowing: `vec3 glowing(vec3 q, vec3 n, vec3 v, float part) { return part == 2.0 ? vec3(0.10, 0.14, 0.12) * uSpark.w * 0.004 : vec3(0.0); }` }));
    const CURVE = `uniform vec3 uRod; vec3 curve(float s, float id) { return vec3(0.28 + 0.95 * s + 0.16 * sin(s * 2.6) + uRod.x * s * s, 0.86 + 1.02 * sin(s * 2.05) * 0.86 - 0.22 * s * s + uRod.y * s * s, uRod.z * s * s); }`;
    fish.add(tubes(1, 40, 8, `${CURVE} float thick(float s, float id) { return 0.042 * (1.0 - 0.6 * s); }`, `void main() { vec3 V = normalize(uCam - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; o = vec4(through(lit(vP, N, V, vec3(0.13, 0.085, 0.07), 1.0, 0.5, 0.5), vP), 1.0); }`, { uRod: rod }));
    const bulb = surface(grid(20, 24), `${CURVE} ${NOPUSH} vec3 shape(vec2 q, float id) { float u = clamp(q.x, 0.0, 1.0) * 3.14159, a = q.y * 6.28318; return curve(1.0, 0.0) + vec3(0.03, 0.02, 0.0) + vec3(sin(u) * cos(a), cos(u) * 1.15, sin(u) * sin(a)) * 0.105; }`, `void main() { vec3 V = normalize(uCam - vP), N = normalize(vN); float f = max(dot(N, V), abs(dot(N, V))); o = vec4(mix(vec3(0.03, 0.42, 0.50), vec3(0.55, 1.0, 0.92), f * f) * (0.9 + 3.4 * f * f * f) * (0.8 + 0.2 * sin(uTime * 2.1)), 1.0); }`, { uRod: rod });
    fish.add(bulb);
    fish.add(threads(7, 14, `${CURVE} vec3 curve2(float s, float id) { return vec3(0.0); }`.replace("vec3 curve2(float s, float id) { return vec3(0.0); }", "").replace("vec3 curve(float s, float id)", "vec3 stalk(float s)").replace(/uRod/g, "uRod") + ` vec3 curve(float s, float id) { float a = id * 0.9; return stalk(1.0) + vec3(0.06 + 0.16 * s, 0.05 - 0.22 * s * s, 0.0) + s * 0.15 * vec3(cos(a), sin(a) * 0.5, sin(a * 1.7)) + 0.03 * s * sin(uTime * 1.5 + id); } float thick(float s, float id) { return 0.010 * (1.0 - s * 0.7); }`, `void main() { float a = 0.7 * vK; o = vec4(mix(vec3(0.10, 0.9, 0.8), vec3(0.05, 0.12, 0.12), vU.y) * 1.2 * a, a); }`, { uRod: rod }));
  }, step(t) {
    fish.scale.setScalar(1.55); swim.value.z = t.time * 1.3; face = follow(face, -2.62 - 0.22 * Math.max(-1, Math.min(1, t.lamp.x / 3)), 1.2, t.dt);
    const bite = ease(0, 0.16, t.time - snap) * (1 - ease(0.25, 1.1, t.time - snap));
    fish.rotation.set(-0.04, face, 0.02 + Math.sin(t.time * 0.3) * 0.05 + 0.12 * bite); fish.position.set(0.45 - 0.9 * bite, -0.3 + Math.sin(t.time * 0.42) * 0.12, 0.9 * bite);
    rod.value.set(Math.sin(t.time * 0.9) * 0.10, Math.sin(t.time * 1.3) * 0.08, Math.sin(t.time * 0.7) * 0.16); fish.updateMatrixWorld();
    LURE.set(1.42 + rod.value.x, 1.62 + rod.value.y, rod.value.z).applyMatrix4(fish.matrixWorld);
    if (t.near > 0.2) { sea.uSpark.value.set(LURE.x, LURE.y, LURE.z + 0.12, 30 * t.near * (0.85 + 0.15 * Math.sin(t.time * 2.1))); sea.uSparkHue.value.setRGB(0.18, 0.95, 0.85); }
    if (t.near > 0.6 && Math.hypot(t.lamp.x + 0.5, t.lamp.y) < 2.0) { caught += t.dt; if (caught > 0.8) t.met(); }
  }, touch(_, t) { snap = t.time; t.sound?.thud(); t.met(); } };
}

const SKIN = `void main() { vec3 V = normalize(uCam - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N;`;

/** A black smoker and its giant tubeworms, which pull in the moment something comes close. */
export function vent(smoke: Puffs, few: boolean): Stop {
  const group = new Group(), r = random(21), n = few ? 84 : 130, cut = few ? 58 : 92, at = new Float32Array(n * 4), how = new Float32Array(n * 4), open = new Float32Array(n).fill(1), tips: Vector3[] = []; let hid = 0, puff = 0;
  for (let i = 0; i < n; i++) { const left = i < cut, a = r() * 6.283, d = Math.sqrt(r()), x = left ? -2.7 + Math.cos(a) * d * 2.5 : 2.9 + Math.cos(a) * d * 1.5, z = (left ? 1.1 : 1.0) + Math.sin(a) * d * 1.25, tall = (left ? 1.5 : 1.0) + r() * 1.5 * (1.15 - d); at.set([x, -3.35 + 0.35 * d, z, r() * 6.283], i * 4); how.set([tall, 0.12 + r() * 0.32, r(), 0.085 + r() * 0.045], i * 4); }
  const BEND = `vec3 trunk(float s) { float a = iAt.w, l = iHow.x; return vec3(iAt.x + cos(a) * iHow.y * s * s * l + 0.05 * s * sin(uTime * 0.6 + iAt.w * 3.0), iAt.y + s * l, iAt.z + sin(a) * iHow.y * s * s * l * 0.6 + 0.15 * s * s); }`;
  const give = (m: Mesh) => { const k = m.material as unknown as { vertexShader: string }; k.vertexShader = k.vertexShader.replace("vK = 0.0;", "vK = iOpen; vH = iHow;"); return m; };
  const io = new InstancedBufferAttribute(open, 1), make = (nu: number, nv: number) => { const g = repeat(grid(nu, nv), { iAt: [at, 4], iHow: [how, 4] }); g.setAttribute("iOpen", io); return g; }, EXTRA = `in vec4 iAt, iHow; in float iOpen; out vec4 vH;`;
  const pipes = give(surface(make(14, 10), `${BEND} ${NOPUSH} vec3 shape(vec2 q, float id) { float s = clamp(q.x, 0.0, 1.0), a = q.y * 6.28318; vec3 c = trunk(s); float w = iHow.w * (0.82 + 0.25 * s + 0.05 * sin(s * 60.0)); return c + vec3(cos(a) * w, 0.0, sin(a) * w); }`, `in vec4 vH; ${SKIN} float s = vU.x; vec3 k = mix(vec3(0.40, 0.33, 0.24), vec3(0.88, 0.85, 0.76), smoothstep(0.0, 0.55, s)) * (0.80 + 0.28 * noise(vec2(vU.y * 9.0, s * 30.0 + vH.z * 50.0))); o = vec4(through(lit(vP, N, V, k, mix(0.35, 1.0, s), 0.45, 0.4), vP), 1.0); }`, {}, {}, EXTRA));
  // The plume: a pale stalk down the middle, and round it thousands of fine red filaments, full of blood.
  const CROWN = `${BEND} uniform float uHairs; vec3 along(float k) { vec3 c = trunk(1.0), up = normalize(c - trunk(0.94)); return c + up * (k * 0.80 * (0.8 + 0.5 * iHow.z) * iOpen - 0.06 - 0.30 * (1.0 - iOpen)); }`;
  const cores = give(surface(make(8, 10), `${CROWN} ${NOPUSH} vec3 shape(vec2 q, float id) { float s = clamp(q.x, 0.0, 1.0), a = q.y * 6.28318; float w = iHow.w * (0.66 + 0.20 * s) * (1.0 - smoothstep(0.90, 1.0, s)) * mix(0.9, 1.0, iOpen); return along(s * 0.94) + vec3(cos(a) * w, 0.0, sin(a) * w * 0.55); }`, `in vec4 vH; ${SKIN} vec3 k = mix(vec3(0.55, 0.02, 0.02), vec3(0.95, 0.66, 0.60), smoothstep(0.55, 0.95, vU.x)); o = vec4(through(lit(vP, N, V, k, 0.5 + 0.5 * vU.x, 0.7, 0.4), vP), 1.0); }`, { uHairs: { value: 1 } }, {}, EXTRA));
  const hairs = few ? 54 : 92, fine = repeat(grid(1, 5, hairs), { iAt: [at, 4], iHow: [how, 4] }); fine.setAttribute("iOpen", io);
  const plumes = fibres(fine, `${CROWN} vec3 curve(float s, float id) {
      float k = (id + 0.5) / uHairs, a = id * 2.39996 + iAt.w, open = iOpen; vec3 c = along(0.04 + 0.92 * k), up = normalize(along(1.0) - along(0.0) + vec3(0.0, 1e-4, 0.0)), d = vec3(cos(a), 0.0, sin(a) * 0.8);
      float l = (0.17 + 0.20 * sin(3.14159 * (0.18 + 0.70 * k))) * mix(0.35, 1.0, open) * (0.85 + 0.3 * hash1(id + iAt.w)); float sway = sin(uTime * 1.2 + iAt.w * 5.0 + k * 3.0) * 0.05 * s * s;
      return c + d * (iHow.w * 0.5 + l * s * (1.0 - 0.28 * s)) + up * (l * (0.35 * s + 0.75 * s * s)) + vec3(sway, 0.0, sway * 0.6);
    } float thick(float s, float id) { return 0.019 * (1.0 - 0.62 * s); }`, `void main() { vec3 V = normalize(uCam - vP); float s = vU.y; vec3 N = normalize(vN + vec3(0.0, 0.35, 0.0) + vB * 0.9); vec3 k = mix(vec3(0.42, 0.006, 0.010), vec3(1.0, 0.085, 0.055), s * 0.85 + 0.15 * hash1(vU.z)); o = vec4(through(lit(vP, N, V, k, 0.35 + 0.65 * s, 0.85, 0.45), vP), 1.0); }`, { uHairs: { value: hairs } }, {}, `in vec4 iAt, iHow; in float iOpen; out vec3 vB;`, `float ba = id * 2.39996 + iAt.w; vB = vec3(cos(ba), 0.2, sin(ba));`, `in vec3 vB;`);
  for (let i = 0; i < n; i++) tips.push(new Vector3(at[i * 4]! + Math.cos(at[i * 4 + 3]!) * how[i * 4 + 1]! * how[i * 4]!, at[i * 4 + 1]! + how[i * 4]! + 0.3, at[i * 4 + 2]!));
  return { id: "vent", group, at: [2.9, 0.1], span: 9.0, lamp: 1.05, async load() {
    const s = new Creature(await load("smoker"), { soft: 0.3, rough: 0.6 }); s.scale.setScalar(1.22); s.position.set(1.0, -0.6, -1.7); group.add(s, pipes, cores, plumes);
    const b = await load("boulder"); for (let i = 0; i < 20; i++) { const k = new Creature(b, { rough: 0.6 }); const low = i > 10; k.position.set(low ? -5.2 + (i - 11) * 1.35 + r() : -4.6 + i * 0.95 + r(), low ? -5.2 - r() * 0.7 : -3.5 + r() * 0.2, low ? 1.2 + r() * 1.2 : 0.2 + r() * 2.0 - (i % 3)); k.scale.setScalar(low ? 1.5 + r() * 0.6 : 0.7 + r() * 0.9); k.rotation.set(r() * 3, r() * 6, r() * 3); group.add(k); }
  }, step(t) {
    if (t.near < 0.2) return;
    for (puff += t.dt * 17; puff > 1; puff--) smoke.add(new Vector3(0.86 + (Math.random() - 0.5) * 0.2, 2.25, -1.7).multiplyScalar(group.scale.x).add(group.position), new Vector3((Math.random() - 0.5) * 0.25, 1.15 + Math.random() * 0.5, (Math.random() - 0.5) * 0.25), 0.62 * group.scale.x, t.time, [0.34, 0.31, 0.29]);
    let gone = 0;
    for (let i = 0; i < n; i++) { const p = tips[i]!, d = Math.hypot(p.x - t.lamp.x, p.y - t.lamp.y), shut = d < 1.05 && t.speed > 0.25 && t.near > 0.5; open[i] = shut ? follow(open[i]!, 0.0, 15, t.dt) : Math.min(1, open[i]! + t.dt * (0.10 + 0.14 * how[i * 4 + 2]!)); if (open[i]! < 0.3) gone++; }
    io.needsUpdate = true; if (gone > 3) { if (hid === 0) t.sound?.chime(3); hid++; t.met(); } else hid = 0;
  }, touch(p, t) { for (let i = 0; i < n; i++) if (!p || tips[i]!.distanceTo(new Vector3(p.x, p.y, tips[i]!.z)) < 1.8) open[i] = 0; t.sound?.chime(3); t.met(); } };
}

/** The dumbo octopus flies with its ears. */
export function octopus(): Stop {
  const group = new Group(), one = new Group(), move = { value: new Vector3(0, 0, 0) }, blush = { value: 0 }; group.add(one); let hello = -99; const goal = new Vector3(), pos = new Vector3(0, 0.2, 0);
  const DEFORM = /* glsl */ `uniform vec3 uMove; // flap, squeeze, lean
    vec3 skirt(vec2 q) { // eight arms with skin stretched between them, free only at the tips
      float v = clamp(q.y, 0.0, 1.0), a = q.x * 6.28318531, lobe = 0.5 + 0.5 * cos(a * 8.0), arm = pow(lobe, 7.0), sq = uMove.y, web = mix(0.72, 1.0, pow(lobe, 1.6)), w = v * web;
      float r = 0.55 + (1.12 - 0.58 * sq) * sin(min(w * 1.10, 1.0) * 1.5708), y = -0.02 - w * (0.34 + 0.60 * sq) - 0.34 * w * w;
      float tip = smoothstep(0.66, 1.0, v); r += tip * arm * 0.20 * (1.0 - 1.1 * sq); y += tip * arm * (0.16 - 0.30 * sq) + 0.035 * sin(a * 3.0 + uTime * 1.3) * v;
      float thick = arm * 0.050 * (1.0 - 0.75 * v) * smoothstep(0.0, 0.15, v); r += thick * 0.6; y += thick * 1.3 - (1.0 - lobe) * 0.10 * sin(v * 3.14159);
      return vec3(cos(a) * r, y, sin(a) * r);
    }
    void deform(inout vec3 p, inout vec3 n, float part, float ao, float thin) {
      if (part == 4.0) { vec2 q = vec2(ao, thin); float e = 0.004; p = skirt(q); n = normalize(cross(skirt(q + vec2(e, 0.0)) - skirt(q - vec2(e, 0.0)), skirt(q + vec2(0.0, e)) - skirt(q - vec2(0.0, e)))); }
      else if (part == 5.0) { float s = sign(p.z), a = (uMove.x * 0.95 - 0.30 * thin * cos(uTime * 2.0)) * (0.35 + 0.65 * thin); vec3 q = p - vec3(0.0, 0.70, s * 0.46); float c = cos(a), d = sin(a); p = vec3(0.0, 0.70, s * 0.46) + vec3(q.x, q.y * c + abs(q.z) * d, s * (abs(q.z) * c - q.y * d)); n = normalize(vec3(n.x, n.y * c + abs(n.z) * d * s, n.z * c)); }
    }`;
  return { id: "octopus", group, solo: [0, -0.35, 0.92], at: [3.3, 0.05], span: 5.7, lamp: 1.0, async load() {
    one.add(new Creature(await load("octopus"), { deform: DEFORM, uniforms: { uMove: move, uBlush: blush }, soft: 1, glowing: `uniform float uBlush; vec3 glowing(vec3 q, vec3 n, vec3 v, float part) { float d = length(uLamp - vP); return vec3(0.55, 0.05, 0.03) * lampColour(d) * uBlush * (part == 0.0 ? smoothstep(0.1, 0.6, vSkin.r) : 1.0) * 0.22; }` }));
  }, step(t) {
    const since = t.time - hello, glad = since < 5 ? ease(0, 0.3, since) * (1 - ease(3.6, 5, since)) : 0, rate = mix(1.9, 5.4, glad); move.value.z += t.dt * rate;
    move.value.x = Math.sin(move.value.z) * mix(0.62, 0.95, glad); move.value.y = 0.5 + 0.5 * Math.sin(move.value.z * 0.5 - 0.7); blush.value = follow(blush.value, glad, 3, t.dt);
    goal.set(Math.max(-1.1, Math.min(1.1, t.lamp.x * 0.25)), Math.max(-0.7, Math.min(0.9, t.lamp.y * 0.25 + 0.2)), 0); pos.lerp(goal, 1 - Math.exp(-t.dt * 0.7));
    one.position.copy(pos); one.position.y += Math.sin(t.time * 0.5) * 0.15 + 0.35 * Math.sin(Math.min(Math.PI, Math.max(0, since * 1.3))) * (since < 3 ? 1 : 0); one.rotation.set(0.12, -0.85 + Math.sin(t.time * 0.2) * 0.25 + (since < 2.2 ? ease(0, 2.2, since) * Math.PI * 2 : 0), Math.sin(t.time * 0.37) * 0.10); one.scale.setScalar(1.22);
  }, touch(_, t) { if (t.time - hello > 2) { hello = t.time; t.sound?.chime(4); } t.met(); } };
}

/** The deepest fish anyone has filmed. It is not frightened of you. */
export function snailfish(): Stop {
  const group = new Group(), fish = new Group(), swim = { value: { x: 0.34, y: 1.75, z: 0, w: 1.46 } }, pos = new Vector3(0.8, 0.5, -1), goal = new Vector3(); group.add(fish); let yaw = -0.5, close = 0;
  const others = [new Group(), new Group()], beats = [{ value: { ...swim.value } }, { value: { ...swim.value } }];
  return { id: "snailfish", group, at: [2.6, 0.2], span: 6.4, lamp: 0.95, async load() {
    const m = await load("snailfish"); fish.add(new Creature(m, { deform: SWIM, uniforms: { uSwim: swim }, soft: 1, rays: 26, crisp: 0.35 })); others.forEach((g, i) => { g.add(new Creature(m, { deform: SWIM, uniforms: { uSwim: beats[i]! }, soft: 1, rays: 26, crisp: 0.35 })); group.add(g); });
  }, step(t) {
    goal.set(Math.max(t.narrow ? -1 : yaw < -1.6 ? -0.5 : 1.3, t.lamp.x - 1.5 * Math.cos(yaw)), Math.max(-1.7, Math.min(1.9, t.lamp.y)) - 0.1, 0); if (t.near < 0.5) goal.set(0.4, 0.3, 0);
    const d = goal.clone().sub(pos), v = Math.min(1.5, d.length() * 0.8); pos.addScaledVector(d.normalize(), v * t.dt); swim.value.z += t.dt * (2.2 + v * 3.2); swim.value.x = 0.26 + 0.12 * v;
    yaw = follow(yaw, t.lamp.x < pos.x - 0.3 ? -Math.PI + 0.45 : -0.45, 1.5, t.dt); fish.position.copy(pos); fish.rotation.set(0, yaw, Math.max(-0.3, Math.min(0.3, d.y * 0.25)) * (yaw < -1.6 ? -1 : 1)); fish.scale.setScalar(1.12);
    others.forEach((g, i) => { const k = t.time * (0.16 + i * 0.05) + i * 2.6; g.position.set(Math.sin(k) * 3.4 + (i ? 1.8 : -1), 1.7 - i * 3.2 + Math.sin(k * 2.1) * 0.4, -4.2 - i * 1.6); g.rotation.y = Math.cos(k) > 0 ? -0.3 : -2.85; g.scale.setScalar(0.85); beats[i]!.value.z = t.time * 2.7 + i; });
    if (t.near > 0.6 && v < 0.5 && Math.abs(t.lamp.x) < 4) { close += t.dt; if (close > 1.3) t.met(); }
  }, touch(_, t) { t.sound?.chime(5); t.met(); } };
}

/** The gardens at 9,533 metres. They open where your light falls, and the floodlights show how far they go. */
export function garden(few: boolean): Stop {
  const group = new Group(), r = random(77), n = few ? 1500 : 3400, at = new Float32Array(n * 4), how = new Float32Array(n * 4), open = new Float32Array(n).fill(0.04), clams = few ? 150 : 320, ca = new Float32Array(clams * 4), cb = new Float32Array(clams * 4), FLOOR = -2.35; let lights = -99, was = -1; const heart = new Vector3();
  // The sea floor is worked out here once, so that everything can stand on it.
  const table = Array.from({ length: 4096 }, () => r()), cell = (x: number, y: number) => table[(((x & 63) * 64 + (y & 63)) & 4095)]!, soft = (t: number) => t * t * (3 - 2 * t);
  const bump = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = soft(x - i), b = soft(y - j); return mix(mix(cell(i, j), cell(i + 1, j), a), mix(cell(i, j + 1), cell(i + 1, j + 1), a), b); };
  const ground = (x: number, z: number) => FLOOR - 0.45 + 0.95 * bump(x * 0.27 + 20, z * 0.27 + 20) + 0.24 * bump(x * 0.9 + 5, z * 0.9) + 0.05 * bump(x * 4, z * 4) + 0.035 * Math.max(-z - 2, 0) ** 1.15;
  const land = grid(few ? 90 : 140, few ? 60 : 90), p = land.getAttribute("position") as BufferAttribute, N = new Float32Array(p.count * 3), e = 0.06;
  for (let i = 0; i < p.count; i++) { const x = (p.getX(i) - 0.5) * 38, z = 14.2 - p.getY(i) ** 1.35 * 38, y = ground(x, z), a = ground(x + e, z) - y, b = ground(x, z + e) - y, l = Math.hypot(a, e, b); p.setXYZ(i, x, y, z); N.set([-a / l, e / l, -b / l], i * 3); }
  land.setAttribute("normal", new BufferAttribute(N, 3));
  const earth = new Mesh(land, paint(`in vec3 position, normal; out vec3 vP, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`, /* glsl */ `in vec3 vP, vN; void main() {
      vec3 V = normalize(uCam - vP), N = normalize(vN); vec2 g = vP.xz; float d = length(uCam - vP), f = noise(g * 23.0), f2 = noise(g * 23.0 + 9.0), b = fbm(g * 2.2); N = normalize(N + 0.38 * smoothstep(26.0, 8.0, d) * vec3(f - 0.5, 0.0, f2 - 0.5));
      vec3 k = mix(vec3(0.17, 0.140, 0.108), vec3(0.37, 0.31, 0.235), b) * (0.78 + 0.44 * f); float film = smoothstep(0.55, 0.74, fbm(g * 0.7 + 20.0)); k = mix(k, vec3(0.80, 0.80, 0.755), film * 0.66); // pale mats of bacteria, where the gas seeps out
      o = vec4(through(lit(vP, N, V, k, 0.9, 0.0, 0.12), vP), 1.0); }`, {}, { side: DoubleSide })); earth.frustumCulled = false;
  const clump = Array.from({ length: 40 }, (_, i) => { const z = 6.2 - ((i * 0.618) % 1) ** 1.2 * 18, wide = (12 - z) * 0.72; return [(((i * 0.755) % 1) - 0.5) * 2 * wide, z, 0.75 + r() * 1.35] as const; });
  for (let i = 0; i < n; i++) { const c = clump[Math.floor(r() * 40)]!, a = r() * 6.283, d = Math.sqrt(-2 * Math.log(1 - r() * 0.95)) * 0.42 * c[2], x = c[0] + Math.cos(a) * d * 1.3, z = Math.min(7.2, c[1] + Math.sin(a) * d); at.set([x, ground(x, z), z, r() * 6.283], i * 4); how.set([(0.55 + r() * 0.75) * (1.15 - 0.16 * Math.min(2, d)), 0.20 + r() * 0.62, 0.018 + r() * 0.013, r()], i * 4); }
  for (let i = 0; i < clams; i++) { const c = clump[Math.floor(r() * 40)]!, a = r() * 6.283, d = 0.4 + r() * 1.9, x = c[0] + Math.cos(a) * d, z = Math.min(7.4, c[1] + Math.sin(a) * d * 0.8), s = 0.11 + r() * 0.10; ca.set([x, ground(x, z) + s * 0.35, z, s], i * 4); cb.set([r() * 0.9 - 0.25, r() * 6.283, r(), 0], i * 4); }
  const STALK = `vec3 stalk(float s) { float l = iHow.x * mix(0.70, 1.0, iOpen), a = iAt.w, b = iHow.y * s * s; return vec3(iAt.x, iAt.y - 0.03, iAt.z) + vec3(cos(a) * b * l + 0.035 * s * sin(uTime * 0.7 + iAt.w * 5.0), l * (s - 0.25 * b * s), sin(a) * b * l); }`;
  const give = (m: Mesh) => { const k = m.material as unknown as { vertexShader: string }; k.vertexShader = k.vertexShader.replace("vK = 0.0;", "vK = iOpen; vH = iHow;"); return m; }, EXTRA = `in vec4 iAt, iHow; in float iOpen; out vec4 vH;`;
  const io = new InstancedBufferAttribute(open, 1), worm = (g: ReturnType<typeof grid>) => { const q = repeat(g, { iAt: [at, 4], iHow: [how, 4] }); q.setAttribute("iOpen", io); return q; };
  const pipes = give(surface(worm(grid(6, 4)), `${STALK} ${NOPUSH} vec3 shape(vec2 q, float id) { float s = clamp(q.x, 0.0, 1.0), a = q.y * 6.28318; return stalk(s) + vec3(cos(a), 0.0, sin(a)) * iHow.z * (0.8 + 0.35 * s); }`, `in vec4 vH; ${SKIN} float band = step(0.5, fract(vU.x * 17.0)); vec3 k = mix(vec3(0.20, 0.145, 0.09), vec3(0.66, 0.57, 0.44), 0.35 * band + 0.55 * smoothstep(0.3, 1.0, vU.x)); o = vec4(through(lit(vP, N, V, k, mix(0.40, 1.0, vU.x), 0.3, 0.3), vP), 1.0); }`, {}, {}, EXTRA));
  // Each worm ends in a tuft of tentacles, red with blood, that fans out like a flower.
  const petals = few ? 9 : 12;
  const tufts = fibres(worm(grid(1, 4, petals)), `${STALK} vec3 curve(float s, float id) {
      float a = (id + 0.3 * hash1(id + iHow.w)) / ${petals.toFixed(1)} * 6.28318, k = iOpen; vec3 c = stalk(1.0), up = normalize(c - stalk(0.9)), x = normalize(cross(up, vec3(0.2, 0.1, 0.97))), y = cross(up, x), d = x * cos(a) + y * sin(a);
      float th = mix(0.10, 1.75, k) * (0.45 + 0.55 * s), l = (0.10 + 0.26 * k) * (0.75 + 0.5 * iHow.w); return c + d * (iHow.z * 0.7 + sin(th) * l * s) + up * (cos(th * 0.72) * l * s) + d * 0.016 * sin(uTime * 1.3 + iAt.w * 7.0 + s * 3.0) * s;
    } float thick(float s, float id) { return 0.022 * (1.0 - 0.55 * s); }`, `void main() { vec3 V = normalize(uCam - vP), N = normalize(vN + vec3(0.0, 0.8, 0.0)); float s = vU.y; vec3 k = mix(vec3(0.34, 0.002, 0.012), mix(vec3(0.72, 0.012, 0.022), vec3(0.98, 0.10, 0.045), vO.y), s); o = vec4(through(lit(vP, N, V, k, 0.25 + 0.75 * s, 0.75, 0.4) * (0.5 + 0.6 * vO.x), vP), 1.0); }`, {}, {}, `in vec4 iAt, iHow; in float iOpen; out vec2 vO;`, `vO = vec2(iOpen, fract(iHow.w * 7.3));`, `in vec2 vO;`);
  const shells = surface(repeat(grid(10, 12), { iAt: [ca, 4], iHow: [cb, 4] }), `${NOPUSH} vec3 shape(vec2 q, float id) { float side = q.y < 0.5 ? 1.0 : -1.0, v = clamp(abs(q.y - 0.5) * 2.0, 0.0, 1.0), u = clamp(q.x, 0.0, 1.0) * 3.14159, w = v * 1.5708; vec3 p = vec3(-cos(u) * 1.45, sin(u) * sin(w) * 1.0, side * sin(u) * cos(w) * 0.42); p.y += 0.10 * (1.0 - v); float a = iHow.y, t = iHow.x; p.yz = mat2(cos(t), sin(t), -sin(t), cos(t)) * p.yz; p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz; return p * iAt.w + iAt.xyz; }`, `${SKIN} float ring = 0.5 + 0.5 * sin(abs(vU.y - 0.5) * 120.0); vec3 k = vec3(0.90, 0.885, 0.84) * (0.86 + 0.14 * ring) * (0.85 + 0.25 * noise(vP.xy * 9.0)); o = vec4(through(lit(vP, N, V, k, 0.9, 0.25, 0.7), vP), 1.0); }`, {}, {}, `in vec4 iAt, iHow;`);
  group.add(earth, pipes, tufts, shells);
  return { id: "garden", group, at: [0, 0], span: 0, lamp: 1.5, floor: FLOOR, load: () => Promise.resolve(), step(t) {
    if (t.near < 0.1) return; if (t.end && lights < 0) { lights = t.time; heart.set(2, 0, 2); } // nobody should go home without seeing it
    const wave = (t.time - lights - 0.4) * 5.5, lit = lights > 0; let out = 0, moved = 0;
    sea.uFlood.value = lit ? t.near * (ease(0, 0.25, t.time - lights) * 0.35 + ease(0.5, 2.6, t.time - lights) * 0.65) * (t.time - lights < 0.5 && Math.sin((t.time - lights) * 70) > 0.2 ? 0.3 : 1) : 0;
    for (let i = 0; i < n; i++) {
      const was_ = open[i]!; if (was_ >= 1) { out++; continue; }
      const x = at[i * 4]!, z = at[i * 4 + 2]!, near = t.near > 0.45 && Math.hypot(x - t.lamp.x, z - t.lamp.z) < 1.75, late = lit && Math.hypot(x - heart.x, z - heart.z) < wave;
      if (near || late || was_ > 0.35) { open[i] = Math.min(1, was_ + t.dt * (0.45 + 0.8 * how[i * 4 + 3]!)); moved++; } if (open[i]! > 0.6) out++;
    }
    if (moved || was !== n) io.needsUpdate = true; was = n; if (out / n > 0.12) t.met();
  }, touch(p, t) { if (lights < 0) { lights = t.time; heart.set(p?.x ?? 0, 0, 2); t.sound?.bloom(); } t.met(); } };
}
export { DoubleSide, over };
