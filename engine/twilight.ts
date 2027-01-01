import { Group, Points, Vector3, Vector4 } from "three";
import { Creature, load, SWIM } from "./model";
import { ease, fibres, follow, grid, mix, NOPUSH, surface, threads, tubes } from "./parts";
import { glow, over, paint } from "./stage";
import type { Stop, Tick } from "./types";
import { sea } from "./water";

const RAINBOW = `vec3 rainbow(float h) { h = fract(h); vec3 c = clamp(abs(fract(h + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); return c * c * (3.0 - 2.0 * c); }`;

/** A comb jelly. It makes no rainbow of its own: eight rows of beating hairs split up the light you bring. */
export function comb(): Stop {
  const group = new Group(), body = new Group(); group.add(body);
  const EGG = `vec3 egg(vec2 q, float k) { float u = clamp(q.x, 0.0, 1.0) * 3.14159265, a = q.y * 6.28318531; float r = pow(sin(u), 0.86) * (0.86 + 0.045 * cos(a * 8.0) * sin(u)) * k, y = cos(u) * 1.18 * k; return vec3(cos(a) * r, y + 0.03 * sin(uTime * 0.9), sin(a) * r * 0.93); }`;
  const shell = (k: string, inner: boolean) => surface(grid(64, 128), `${EGG} ${NOPUSH} vec3 shape(vec2 q, float id) { return egg(q, ${k}); }`, /* glsl */ `${RAINBOW}
    void main() {
      vec3 V = normalize(uCam - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; float rim = pow(1.0 - abs(dot(N, V)), 2.2), u = vU.x, a = vU.y * 6.28318531;
      vec3 L = uLamp - vP; float d = length(L); L /= d; vec3 H = normalize(L + V), lamp = lampColour(d);
      float a0 = rim * 0.30 + 0.022; vec3 c = lamp * (rim * 0.55 + 0.10 + pow(max(dot(N, H), 0.0), 120.0) * 3.0) + (uUp + uHaze) * rim;
      ${inner ? `float gut = smoothstep(0.55, 0.15, abs(vU.y * 2.0 - 1.0 - 0.0)) ; a0 = rim * 0.10 + 0.05; c = lamp * vec3(0.9, 0.55, 0.45) * 0.28 + uHaze * 0.2; o = vec4(through(c, vP) * a0, a0); return;` : ""}
      float row = abs(fract(a * 8.0 / 6.28318531) - 0.5) * 2.0, on = smoothstep(0.80, 0.88, row) * smoothstep(0.10, 0.17, u) * smoothstep(0.90, 0.80, u);
      float plate = u * 62.0, wave = sin(u * 30.0 - uTime * 5.5 + floor(a * 8.0 / 6.28318531 + 0.5) * 1.3), hair = pow(abs(sin(plate * 3.14159)), 0.6);
      vec3 split = rainbow(u * 2.2 + dot(H, N) * 1.4 - uTime * 0.28 + wave * 0.20 + row * 0.35); float flash = pow(0.5 + 0.5 * wave, 3.0);
      vec3 fire = split * lamp * on * hair * (0.35 + 2.5 * flash) * 1.25; a0 = max(a0, on * hair * 0.30);
      o = vec4(through(c * a0 + fire, vP), a0);
    }`, {}, { ...over });
  const inner = shell("0.42", true), outer = shell("1.0", false); inner.scale.set(0.55, 1.5, 0.35); inner.renderOrder = 3; outer.renderOrder = 4;
  // Two fishing lines with side branches, let out and wound in.
  const LINE = /* glsl */ `vec3 main_(float s, float side) { float l = 4.6; return vec3(side * (0.36 + 0.5 * s + 0.55 * sin(s * 3.2 - uTime * 0.35 + side)), 0.15 + s * l * 0.5 - s * s * l * 1.1, -0.1 - 0.7 * s + 0.4 * sin(s * 4.0 + uTime * 0.3)); }`;
  const lines = threads(2, 60, `${LINE} vec3 curve(float s, float id) { return main_(s, id * 2.0 - 1.0); } float thick(float s, float id) { return 0.016 * (1.0 - 0.5 * s) * smoothstep(-0.02, 0.10, s); }`, `void main() { float a = 0.55 * vK; o = vec4(through(lampColour(length(uLamp - vP)) * vec3(1.0, 0.72, 0.62) * 0.55 + uHaze * 0.4, vP) * a, a); }`);
  const side = threads(124, 10, `${LINE} vec3 curve(float s, float id) { float k = 0.10 + 0.90 * mod(id, 62.0) / 62.0, w = floor(id / 62.0) * 2.0 - 1.0; vec3 p = main_(0.08 + k * 0.9, w); float l = 0.55 * sin(3.14159 * (0.12 + 0.8 * k)); return p + vec3(w * 0.10 * s + sin(s * 5.0 + id - uTime) * 0.05 * s, -s * l, sin(id * 2.3) * 0.16 * s); } float thick(float s, float id) { return 0.004; }`, `void main() { float a = 0.34 * vK * (1.0 - vU.y * 0.6); o = vec4(through(lampColour(length(uLamp - vP)) * vec3(1.0, 0.8, 0.72) * 0.6 + uHaze * 0.4, vP) * a, a); }`);
  body.add(lines, side, inner, outer);
  let lit = 0;
  return { id: "comb", group, at: [3.2, 0.6], span: 4.6, lamp: 1, load: () => Promise.resolve(), step(t) {
    body.rotation.set(0.25 + Math.sin(t.time * 0.17) * 0.16, t.time * 0.16, -0.22 + Math.sin(t.time * 0.13) * 0.14); body.position.y = Math.sin(t.time * 0.3) * 0.16; body.scale.setScalar(1.35);
    if (t.near > 0.6 && Math.hypot(t.lamp.x, t.lamp.y) < 2.2) { lit += t.dt * (0.3 + Math.min(1, t.speed / 3)); if (lit > 0.9) t.met(); }
  }, touch(_, t) { t.met(); t.sound?.chime(1); } };
}

/** The barreleye hangs still and watches your lamp through the top of its own head. */
export function barreleye(): Stop {
  const group = new Group(), fish = new Group(), eyes: Group[] = [], swim = { value: { x: 0.10, y: 2.2, z: 0, w: 1.34 } }, tip = new Vector3(), up = new Vector3(0, 1, 0);
  group.add(fish); let watched = 0, yaw = -0.42;
  return { id: "barreleye", group, at: [3.3, 0.0], span: 5.2, lamp: 1.15, async load() {
    const [m, e] = await Promise.all([load("barreleye"), load("barreleye-eye")]);
    for (const z of [1, -1]) { const g = new Group(); g.position.set(0.50, 0.14, 0.150 * z); g.add(new Creature(e, { soft: 1, glowing: `vec3 glowing(vec3 q, vec3 n, vec3 v, float part) { if (part < 2.5) return vec3(0.0); float f = max(dot(n, v), 0.0), deep = pow(f, 2.2); vec3 c = mix(vec3(0.0005, 0.020, 0.006), vec3(0.020, 0.34, 0.075), deep); c = mix(c, vec3(0.001, 0.035, 0.012), smoothstep(0.86, 0.95, f) * 0.72); c += vec3(0.05, 0.36, 0.10) * exp(-sq((f - 0.80) * 13.0)) * 0.55; return c * uLampOn * 1.5; }` })); eyes.push(g); fish.add(g); }
    fish.add(new Creature(m, { deform: SWIM, uniforms: { uSwim: swim }, rays: 13 }));
  }, step(t) {
    fish.scale.setScalar(1.72); swim.value.z = t.time * 1.5;
    yaw = follow(yaw, t.lamp.x < -0.4 ? -2.62 : -0.48, 1.1, t.dt);
    fish.rotation.set(0.05 + Math.sin(t.time * 0.4) * 0.05, yaw, Math.sin(t.time * 0.33) * 0.05); fish.position.set(0, Math.sin(t.time * 0.5) * 0.10, 0); fish.updateMatrixWorld();
    for (const e of eyes) {
      tip.copy(t.lamp).add(new Vector3(0, 0, 2.4)).applyMatrix4(group.matrixWorld); fish.worldToLocal(tip); tip.sub(e.position).normalize();
      if (tip.y < -0.25) { tip.y = -0.25; tip.normalize(); } // they cannot look down through their own jaw
      const q = e.quaternion.clone(); e.quaternion.setFromUnitVectors(up, tip); const goal = e.quaternion.clone(); e.quaternion.copy(q).slerp(goal, 1 - Math.exp(-t.dt * 7));
    }
    if (t.near > 0.6 && t.speed > 0.6) { watched += t.dt; if (watched > 0.7) t.met(); }
  }, touch(_, t) { t.met(); } };
}

/** A giant squid. `open` folds its arms out like petals. */
function makeSquid() {
  const group = new Group(), open = { value: 0 };
  const arm = tubes(10, 64, 12, /* glsl */ `uniform float uOpen;
    float thick(float s, float id) { float t = step(7.5, id); return mix(0.135 * pow(1.0 - s * 0.97, 0.85) + 0.006, 0.046 - 0.022 * s + 0.050 * smoothstep(0.78, 0.88, s) * smoothstep(1.0, 0.90, s), t); }
    vec3 curve(float s, float id) {
      float t = step(7.5, id), a = (mod(id, 8.0) + 0.5 + t * 1.5) / 8.0 * 6.28318531, l = mix(3.0 + 0.35 * sin(id * 2.7), 5.4, t), open = uOpen * mix(1.0, 0.42, t); vec2 d = vec2(cos(a), sin(a)), w = vec2(-d.y, d.x);
      float bend = open * 1.28, th = bend * sin(min(s * 1.25, 1.0) * 1.5708); // arms fold outwards like petals, tips curling
      float x = 0.0, r = 0.0; for (int i = 0; i < 6; i++) { float q = s * (float(i) + 0.5) / 6.0, h = bend * sin(min(q * 1.6, 1.0) * 1.5708) - open * 1.9 * q * q * q; x += cos(h) * s / 6.0; r += sin(h) * s / 6.0; }
      float wig = sin(s * 5.2 - uTime * 1.7 + id * 1.9) * 0.20 * s * s * l * 0.5;
      return vec3(0.86 + x * l, d * (0.22 * (1.0 - 0.4 * s * (1.0 - open)) + r * l) + w * wig + d * wig * 0.3);
    }`, /* glsl */ `
    void main() {
      vec3 V = normalize(uCam - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; float s = vU.x, v = vU.y, a = (mod(vU.z, 8.0) + 0.5) / 8.0;
      vec3 k = mix(vec3(0.54, 0.13, 0.07), vec3(0.78, 0.40, 0.25), noise(vec2(s * 22.0, v * 5.0 + vU.z * 7.0)));
      float in_ = smoothstep(0.24, 0.16, abs(fract(v - 0.02) - 0.5)); vec2 c2 = vec2(fract(s * 34.0) - 0.5, (abs(fract(v - 0.02) - 0.5) - 0.085) * 9.0); float cup = length(c2); // two rows of suckers
      k = mix(k, vec3(0.86, 0.72, 0.58), in_ * 0.8); k *= 1.0 - 0.75 * in_ * smoothstep(0.26, 0.16, cup); k += vec3(0.20, 0.16, 0.12) * in_ * smoothstep(0.10, 0.0, abs(cup - 0.34));
      o = vec4(through(lit(vP, N, V, k, 0.95, 0.35, 0.7), vP), 1.0);
    }`, { uOpen: open });
  return { group, open, async load() { group.add(new Creature(await load("squid"), { soft: 0.7, rays: 20, deform: `void deform(inout vec3 p, inout vec3 n, float part, float ao, float thin) { if (part == 1.0) { p.y += sin(p.x * 5.0 + uTime * 3.2) * 0.16 * thin; } else if (p.x < -0.2) { float k = 1.0 - 0.06 * (0.5 + 0.5 * sin(uTime * 2.4)); p.yz *= k; } }` }), arm); } };
}
/** The squid alone, for the field guide. */
export function squid(): Stop {
  const group = new Group(), s = makeSquid(); group.add(s.group);
  return { id: "giant-squid", group, solo: [0.3, 0.2, 1.16], at: [0, 0], span: 10.6, lamp: 1.3, load: s.load, step(t) { s.group.position.set(1.4, 0.2, 0); s.group.rotation.set(Math.sin(t.time * 0.5) * 0.06, Math.PI + 0.42 + Math.sin(t.time * 0.2) * 0.1, -0.12); s.open.value = 0.42 + 0.26 * Math.sin(t.time * 0.45); } };
}

/** An alarm jelly, and what answers the alarm. */
export function alarm(): Stop {
  const group = new Group(), jelly = new Group(), { group: squid, open, load: wake } = makeSquid(), flash = { value: -99 }; group.add(jelly, squid);
  const LOBES = 22, BEAT = `float beat(float t) { t = fract(t); return smoothstep(0.0, 0.22, t) * smoothstep(1.0, 0.26, t); }`;
  // From the middle out: a flat dome, a deep groove, a ring of thick blocks, and a thin scalloped skirt.
  const CROWN = /* glsl */ `${BEAT} vec3 crown(float u, float a) {
      float c = beat(uTime * 0.36 - 0.10 * u), block = pow(0.5 + 0.5 * cos(a * ${LOBES}.0), 0.55), flap = pow(abs(cos(a * ${LOBES / 2}.0)), 0.45), r, y;
      if (u < 0.40) { float k = u / 0.40; r = 0.60 * sin(k * 1.5708); y = 0.30 * cos(k * 1.5708) + 0.10 + 0.010 * cos(a * ${LOBES}.0) * k * k; }
      else if (u < 0.48) { float k = (u - 0.40) / 0.08; r = mix(0.60, 0.655, k); y = 0.10 - 0.105 * sin(k * 3.14159) + 0.02 * k; }
      else if (u < 0.76) { float k = (u - 0.48) / 0.28; r = mix(0.655, 0.93, k); y = 0.12 - 0.17 * k * k + 0.085 * block * pow(sin(3.14159 * clamp(k, 0.0, 1.0)), 0.6) - 0.03 * (1.0 - block) * sin(3.14159 * k); }
      else { float k = (u - 0.76) / 0.24; r = 0.93 + k * (0.10 + 0.20 * flap); y = -0.05 - k * (0.10 + 0.20 * flap) - 0.10 * k * k + 0.022 * block * (1.0 - k); }
      r *= 1.0 - 0.17 * c * u * u; y -= 0.15 * c * u * u; return vec3(cos(a) * r, y, sin(a) * r); }`;
  const LIVE = /* glsl */ `uniform float uFlash;
    // Blue light that runs round the rim: three heads, each with a tail. Any one spot lights up about twice a second, never faster.
    float wheel(float a) { float age = uTime - uFlash; if (age < 0.0) return 0.0; float h = a / 6.28318531, w = 0.0; for (int i = 0; i < 3; i++) { float d = fract(h - age * 0.70 + float(i) / 3.0); w += exp(-d * 9.0) * smoothstep(0.0, 0.05, d) * 1.5; } return w * exp(-max(age - 5.0, 0.0) * 0.8) * smoothstep(0.0, 0.2, age); }
    float perBlock(float a) { return floor(a * ${LOBES}.0 / 6.28318531 + 0.5) * 6.28318531 / ${LOBES}.0; }`;
  const top = surface(grid(96, 264), `${CROWN} ${NOPUSH} vec3 shape(vec2 q, float id) { return crown(clamp(q.x, 0.0, 1.0), q.y * 6.28318531); }`, /* glsl */ `${LIVE}
    void main() {
      vec3 V = normalize(uCam - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; float u = vU.x, a = vU.y * 6.28318531, block = 0.5 + 0.5 * cos(a * ${LOBES}.0), rim = pow(1.0 - abs(dot(N, V)), 2.5);
      float fine = noise(vec2(a * 60.0, u * 7.0)), skirt = smoothstep(0.74, 0.80, u), ring = smoothstep(0.47, 0.52, u) * (1.0 - skirt), groove = smoothstep(0.36, 0.42, u) * smoothstep(0.51, 0.46, u);
      vec3 k = mix(vec3(0.30, 0.008, 0.014), vec3(0.42, 0.018, 0.020), smoothstep(0.35, 0.0, u)) * (0.80 + 0.35 * fine);
      k = mix(k, mix(vec3(0.17, 0.005, 0.010), vec3(0.62, 0.050, 0.035), block) * (0.85 + 0.3 * fine), ring); k = mix(k, mix(vec3(0.40, 0.030, 0.025), vec3(0.78, 0.17, 0.10), smoothstep(0.80, 1.0, u)) * (0.75 + 0.45 * fine), skirt); k *= 1.0 - 0.88 * groove;
      float ao = mix(1.0, 0.45, ring * (1.0 - block)) * (1.0 - 0.6 * groove); if (!gl_FrontFacing) { k *= 0.42; ao *= 0.6; }
      vec3 c = lit(vP, N, V, k, ao, mix(0.25, 0.85, skirt), 0.72) + k * lampColour(length(uLamp - vP)) * rim * 0.35;
      // The light sits where each block meets the skirt, and leaks a little way into the flesh around it.
      float w = wheel(perBlock(a)), soft = wheel(a), lamp = exp(-sq((u - 0.775) / 0.020)) * pow(block, 5.0), seam = exp(-sq((u - 0.775) / 0.007)), vein = exp(-sq((u - 0.445) / 0.014));
      vec3 blue = vec3(0.010, 0.17, 1.0); c += blue * (w * lamp * 9.0 + soft * seam * 2.2 + soft * vein * 0.55) + (k * vec3(0.2, 0.5, 1.0) * 0.5 + vec3(0.001, 0.016, 0.085)) * soft * smoothstep(0.50, 0.76, u) * smoothstep(1.06, 0.80, u) * 2.2;
      o = vec4(through(c, vP), 1.0);
    }`, { uFlash: flash }, { defines: { DIM: 1 } });
  const arms = fibres(grid(1, 56, LOBES + 1), `${CROWN} vec3 curve(float s, float id) { float a = (id + 0.5) / ${LOBES}.0 * 6.28318531, one = step(${LOBES - 0.5}, id); if (one > 0.5) a = 0.4284; float l = mix(1.35 + 0.9 * hash1(id), 5.4, one); vec3 e = crown(0.765, a), d = vec3(cos(a), 0.0, sin(a)), side = vec3(-d.z, 0.0, d.x); float lag = beat(uTime * 0.36 - 0.07 - s * 0.5), turn = (hash1(id * 3.7) - 0.5) * 1.5;
      return e + d * (s * l * 0.60 * (1.0 - 0.50 * s)) + vec3(0.0, l * (0.24 * s - 0.74 * s * s) - lag * 0.2 * s, 0.0) + side * l * turn * s * s * 0.30 + s * 0.17 * vec3(sin(s * 6.0 - uTime * 0.8 + id), 0.5 * sin(s * 8.0 - uTime + id * 2.0), cos(s * 5.3 - uTime * 0.7 + id * 1.9)); } float thick(float s, float id) { return mix(0.024, 0.034, step(${LOBES - 0.5}, id)) * (1.0 - 0.72 * s); }`,
    `${LIVE} void main() { vec3 V = normalize(uCam - vP), N = normalize(vN); float s = vU.y; vec3 k = mix(vec3(0.44, 0.030, 0.028), vec3(0.80, 0.20, 0.13), s) * (0.85 + 0.25 * sin(s * 190.0)); vec3 c = lit(vP, N, V, k, 1.0, 0.7, 0.6); float a = vK * smoothstep(1.0, 0.86, s); o = vec4(through(c, vP) * a + vec3(0.010, 0.17, 1.0) * wheel((vU.z + 0.5) / ${LOBES}.0 * 6.28318531) * exp(-s * 9.0) * 2.0, a); }`, { uFlash: flash }, { ...over, defines: { DIM: 1 } });
  jelly.add(top, arms);

  let called = -99; const from = new Vector3(8.5, -5.2, -17), here = new Vector3(2.1, -1.35, -1.9), place = new Vector3();
  const call = (t: Tick) => { flash.value = t.time; t.sound?.alarm(); if (t.time - called > 13) called = t.time + 0.8; t.met(); };
  const stop: Stop = { id: "alarm", group, at: [2.7, 0.7], span: 5.6, lamp: 0.75, load: wake, step(t) {
    jelly.position.set(Math.sin(t.time * 0.19) * 0.2, 0.25 + Math.sin(t.time * 0.27) * 0.2, 0); jelly.rotation.set(0.50 + Math.sin(t.time * 0.15) * 0.10, t.time * 0.07, 0.26 + Math.sin(t.time * 0.12) * 0.12); jelly.scale.setScalar(1.25);
    const age = t.time - flash.value, blaze = age > 0 ? ease(0, 0.15, age) * Math.exp(-Math.max(age - 5, 0) * 0.8) : 0;
    stop.lamp = mix(0.75, t.time - called < 8 && t.time > called ? 0.46 : 0.30, blaze);
    if (t.near > 0.3 && blaze > 0.01) { jelly.getWorldPosition(place); sea.uSpark.value.set(place.x + Math.cos(t.time * 4.4) * 0.5, place.y - 0.3, place.z + 0.4, 6 * blaze * t.near); sea.uSparkHue.value.setRGB(0.05, 0.36, 1); }
    // It comes out of the dark, arms first, has a look, and is gone in one jet.
    const k = t.time - called, on = k > 0 && k < 11.5; squid.visible = on;
    if (on) {
      const come = ease(0, 5.0, k), leave = ease(8.2, 10.6, k) ** 2; squid.position.copy(from).lerp(here, 1 - (1 - come) ** 1.6).addScaledVector(new Vector3(9, -4, -22), leave); squid.position.x += Math.sin(k * 0.9) * 0.15;
      squid.rotation.set(Math.sin(k * 0.6) * 0.12, Math.PI + mix(0.75, 0.42, ease(2.5, 6, k)), mix(-0.34, -0.16, come)); squid.scale.setScalar(0.92); open.value = ease(3.4, 5.6, k) * (1 - ease(7.9, 8.5, k)) * (0.86 + 0.06 * Math.sin(k * 2));
    }
  }, touch(_, t) { call(t); } };
  return stop;
}

/** A sperm whale, drawn only by sound: each call lights up whatever it touches. */
export function whale(): Stop {
  const group = new Group(), pings = [0, 1, 2, 3].map(() => new Vector4(0, 0, 0, -99)), beat = { value: 0 }; let next = 0, own = 0, cloud: Group | null = null, asked = 0;
  const ping = (p: Vector3, time: number) => { const q = pings[next]!; next = (next + 1) % 4; q.x = p.x; q.y = p.y; q.z = p.z; q.w = time; };
  return { id: "whale", group, at: [0, 0.1], span: 0, lamp: 0.0, async load() {
    const m = await load("whale");
    const skin = paint(/* glsl */ `in vec3 position; in vec4 normal, aMore; uniform vec3 uLow, uSize; uniform vec4 uPing[4]; uniform float uBeat; out vec3 vC;
      void main() {
        vec3 p = position * uSize + uLow; float k = clamp((1.5 - p.x) / 9.7, 0.0, 1.0); p.y += sin(uBeat - k * 2.2) * 1.05 * k * k; p.y += 0.0;
        vec4 W = modelMatrix * vec4(p, 1.0); vec3 n = normalize(mat3(modelMatrix) * normal.xyz), v = normalize(uCam - W.xyz); vec4 q = viewMatrix * W; gl_Position = projectionMatrix * q;
        vec3 out_ = normalize(mat3(modelMatrix) * vec3(0.0, p.y * 0.45, p.z)); float face = smoothstep(-0.15, 0.35, dot(n, v)) * smoothstep(-0.22, 0.12, dot(out_, v)), rim = pow(1.0 - abs(dot(n, v)), 2.0), e = 0.0;
        for (int i = 0; i < 4; i++) { float age = uTime - uPing[i].w, far = length(W.xyz - uPing[i].xyz), d = far - age * 8.0; if (age > 0.0 && age < 12.0) e += exp(-d * d * 1.1) * 2.6 + (d < 0.0 ? exp(d * 0.085) * 1.15 : 0.0); }
        float s = hash1(float(gl_VertexID)); float turn = smoothstep(0.96, 0.60, aMore.x); e *= face * (0.16 + 0.55 * s * s + 1.0 * rim + 1.1 * turn);
        vC = mix(vec3(0.10, 0.52, 0.95), vec3(0.85, 1.0, 1.0), clamp(e * 0.28, 0.0, 1.0)) * e * 0.60; gl_PointSize = clamp((0.020 + 0.018 * s) * length(modelMatrix[0].xyz) * projectionMatrix[1][1] * uRes.y / -q.z * 0.5 * 2.0, 1.5, 9.0); if (e < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`, `in vec3 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; o = vec4(vC * smoothstep(1.0, 0.25, r), 0.0); }`, { uLow: { value: m.low }, uSize: { value: m.size }, uPing: { value: pings }, uBeat: beat }, { ...glow });
    cloud = new Group(); for (const side of [1, -1]) { const half = new Points(m.geometry, skin); half.scale.z = side; half.frustumCulled = false; half.renderOrder = 5; cloud.add(half); } group.add(cloud);
  }, step(t) {
    beat.value = t.time * 0.95; if (!cloud) return;
    cloud.position.set((t.narrow ? 1.7 : 4.9 * t.wide) - 1.4 * t.offset + Math.sin(t.time * 0.1) * 0.5, (t.narrow ? 2.2 : 0.2) + Math.sin(t.time * 0.21) * 0.35, t.narrow ? -4 : -2.2); cloud.rotation.set(-0.06, Math.PI + (t.narrow ? 0.95 : 0.62), -0.05 + Math.sin(t.time * 0.17) * 0.04); cloud.scale.setScalar(t.narrow ? 0.60 : 0.84 * Math.min(1, t.wide));
    if (t.alone) { const k = (t.wide * 14.7 * 0.94) / 17; cloud.scale.setScalar(k); cloud.position.set(-0.3 * k, Math.sin(t.time * 0.21) * 0.3, -2); }
    // The whale is calling too. If you wait, it finds you first.
    if (t.near > 0.5 && t.time - own > 7.5) { own = t.time; ping(new Vector3(7.4, 0.4, 0).applyMatrix4(cloud.matrixWorld), t.time); t.sound?.click(t.near * 0.6); }
    if (t.near > 0.5 && t.held && t.time - asked > 0.7) { asked = t.time; ping(t.lamp.clone().add(new Vector3(0, 0, 3)).applyMatrix4(group.matrixWorld), t.time); t.sound?.click(1); t.met(); }
  }, touch(p, t) { if (t.time - asked < 0.3) return; asked = t.time; ping((p ?? new Vector3(-4, 1, 0)).clone().add(new Vector3(0, 0, 3)).applyMatrix4(group.matrixWorld), t.time); t.sound?.click(1); t.met(); } };
}
