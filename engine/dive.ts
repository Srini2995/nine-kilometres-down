import { BufferAttribute, BufferGeometry, Mesh, Points, Vector2, Vector3 } from "three";
import { Cup, shrink } from "./cup";
import { angler, garden, living, octopus, snailfish, vent } from "./deep";
import { background, Puffs, snow } from "./drift";
import { ease, follow, mix } from "./parts";
import { crystal, kelp, ledge, sardines, surfaceStop } from "./shallow";
import type { Sound } from "./sound";
import { glow, paint, Stage } from "./stage";
import { alarm, barreleye, comb, squid, whale } from "./twilight";
import type { Stop, Tick } from "./types";
import { sea, setDepth } from "./water";
import { sink } from "@/lib/travel";
import { ORDER, DEPTHS, type StopId } from "@/lib/stops";

const APART = 30, LEVELS = [1, 0.82, 0.66, 0.52];
/** How far a scene may run past the edges of a phone. */
const BLEED: Partial<Record<string, number>> = { sardines: 1.55, ledge: 1.5, vent: 1.5, living: 1.5, alarm: 1.1, snailfish: 1.12, crystal: 1.15, barreleye: 1.1, angler: 1.05 };

export interface Frame { depth: number; stop: number; end: boolean; lamp: { x: number; y: number; on: number } }
export interface Section { top: number; height: number }
interface Options {
  canvas: HTMLCanvasElement;
  /** What is drawn on the cup. Left out in the field guide, where there is no cup. */
  drawing?: HTMLCanvasElement;
  /** Show one animal by itself, in the middle, and let it be turned. */
  only?: StopId | "giant-squid";
  touch: boolean; onFrame?: (f: Frame) => void; onMet?: (id: string) => void }

export class Dive {
  readonly stage: Stage;
  readonly cup: Cup | null;
  sound: Sound | null = null;
  private readonly stops: (Stop | null)[];
  private readonly loaded = new Map<number, Promise<unknown>>();
  private readonly done = new Set<number>();
  private readonly bubbles: Puffs; private readonly sparks: Puffs; private readonly smoke: Puffs;
  private readonly orb: Points;
  private readonly pointer = new Vector2(0.35, 0.1);
  private pointerAt = -99; private held = false; private readonly lamp = new Vector3(2, 0, 2.7); private readonly wake = new Vector2(); private speed = 0;
  private sections: Section[] = []; private raf = 0; private before = 0; private time = 0; private level = 0; private late: number[] = []; private calm = 0; private stopped = false; private frozen = false; private guide = -1; private readonly ray = new Vector3(); private swing = 0; private lastU = 0; private finale = 0; private still = false;
  u = 0;
  /** True while frames are worked out but not drawn, so that nothing waiting to be sent is thrown away. */
  keep = false;
  private readonly one: number;
  /** How far the single animal has been turned, and how fast it is still turning. */
  readonly spin = { x: 0, y: 0, vx: 0, vy: 0 };

  constructor(private readonly o: Options) {
    this.stage = new Stage(o.canvas);
    const { scene } = this.stage;
    this.bubbles = new Puffs(420, "bubble"); this.sparks = new Puffs(900, "spark"); this.smoke = new Puffs(150, "smoke");
    const make: (() => Stop)[] = [surfaceStop, () => kelp(o.touch), crystal, () => sardines(o.touch), ledge, comb, barreleye, o.only === "giant-squid" ? squid : alarm, whale, angler, () => vent(this.smoke, o.touch), living, octopus, snailfish, () => garden(o.touch)];
    this.one = o.only ? ORDER.indexOf(o.only === "giant-squid" ? "alarm" : o.only) : -1;
    this.stops = make.map((f, i) => (this.one < 0 || i === this.one ? f() : null)); if (this.one >= 0) this.u = this.lastU = this.one;
    const dot = new BufferGeometry(); dot.setAttribute("position", new BufferAttribute(new Float32Array(3), 3));
    this.orb = new Points(dot, paint(`out float vS; void main() { vec4 v = viewMatrix * vec4(uLamp, 1.0); gl_Position = projectionMatrix * v; vS = 0.9 * projectionMatrix[1][1] * uRes.y / -v.z; gl_PointSize = vS; }`, `in float vS; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; o = vec4(vec3(1.0, 0.92, 0.78) * uLampOn * (exp(-r * r * 900.0) * 7.0 + exp(-r * 9.0) * 0.42 + exp(-r * 3.4) * 0.05) * smoothstep(1.0, 0.6, r), 0.0); }`, {}, { ...glow, depthTest: false }));
    this.orb.frustumCulled = false; this.orb.renderOrder = 7;
    this.cup = o.drawing ? new Cup(o.drawing) : null;
    scene.add(background(), snow(o.touch ? 1500 : 2600), this.bubbles.mesh, this.sparks.mesh, this.smoke.mesh, this.orb); if (this.cup) scene.add(this.cup.group);
    this.stops.forEach((s, i) => { if (s) { s.group.position.y = -APART * i; s.group.visible = false; scene.add(s.group); } });
    if (o.touch) this.level = 1;
    this.resize();
  }

  /** The number of the only animal there is, in the field guide. */
  get home() { return this.one; }
  get narrow() { return this.stage.camera.aspect < 0.9; }
  private get far() { return this.narrow ? 15 : 12; }
  private get high() { return 2 * this.far * Math.tan((38 * Math.PI) / 360); }

  readonly resize = () => {
    const c = this.o.canvas, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight, dpr = Math.min(window.devicePixelRatio || 1, this.o.touch ? 3 : 2), most = this.o.touch ? 3.3e6 : 5.5e6;
    const k = Math.min(dpr, Math.sqrt(most / (w * h))) * LEVELS[this.level]!;
    this.stage.resize(w * k, h * k, 4);
    this.place();
  };
  place() {
    const wide = this.high * this.stage.camera.aspect;
    this.stops.forEach((s, i) => {
      if (!s) return;
      if (this.one >= 0) { const [x, y, k] = s.solo ?? [0, 0, 1]; s.group.scale.setScalar(k * (s.span ? Math.min(2.4, (0.84 * wide) / s.span, (this.high * 1.12) / s.span) : 1)); s.group.position.set((x * wide) / 14.7, y - APART * i + (this.narrow ? this.high * 0.06 : 0), 0); return; }
      const scale = s.span ? Math.min(this.narrow ? 1.3 : 1.9, ((this.narrow ? 0.98 * (BLEED[s.id] ?? 1) : 0.60 * Math.max(1, (BLEED[s.id] ?? 1) * 0.8)) * wide) / s.span, (this.high * 1.08) / s.span) : 1;
      s.group.scale.setScalar(scale);
      s.group.position.set(this.narrow ? (s.span ? 0 : 0) : (s.at[0] * wide) / 14.7, -APART * i + (this.narrow && s.span ? this.high * 0.17 : s.at[1]), 0);
    });
  }

  /** Where each section of the page is, so scrolling can be turned into sinking. */
  layout(sections: Section[]) { this.sections = sections; }
  private travel(y: number, vh: number) {
    const mid = y + vh * 0.5, s = this.sections, last = ORDER.length - 1;
    if (!s.length) return this.u;
    let i = 0; while (i < s.length - 1 && mid >= s[i + 1]!.top) i++;
    const p = Math.min(1, Math.max(0, (mid - s[i]!.top) / s[i]!.height));
    this.finale = i > last ? ease(0.05, 0.45, p) : 0;
    if (i >= last) { if (i > last) return last; const q = Math.min(p, 0.5); return last - 1 + sink(q) + 0.5; }
    if (i === 0) { const q = Math.max(p, 0.5 * (vh / s[0]!.height)), a = 0.5 * (vh / s[0]!.height); return 0.5 * ease(a + 0.02, 1, q) ** 1.1; }
    return i - 0.5 + sink(p);
  }

  prepare(i: number) {
    const s = this.stops[i]; if (!s || this.loaded.has(i)) return this.loaded.get(i);
    const p = s.load().then(() => { s.group.visible = true; return this.stage.renderer.compileAsync(s.group, this.stage.camera, this.stage.scene); }).then(() => { this.stage.warm(s.group); s.group.visible = false; this.done.add(i); });
    this.loaded.set(i, p); return p;
  }

  start() {
    let i = 0; const next = () => { if (this.stopped || i >= ORDER.length) return; const k = i++; void Promise.resolve(this.prepare(k)).catch((e) => console.warn(ORDER[k], e)).then(() => setTimeout(next, 60)); }; next();
    this.before = performance.now(); this.raf = requestAnimationFrame(this.tick);
  }
  private readonly tick = (now: number) => {
    if (this.stopped) return; this.raf = requestAnimationFrame(this.tick); if (document.hidden) { this.before = now; return; }
    const ms = now - this.before; this.before = now; this.adapt(ms);
    const goal = this.one >= 0 ? this.one : this.travel(window.scrollY, innerHeight), dt = Math.min(ms, 70) / 1000; this.u = Math.abs(goal - this.u) > 2.5 ? goal : follow(this.u, goal, 6.5, dt);
    this.step(dt);
  };

  /** Holds the animals still. Scrolling still works. */
  pause(on: boolean) { this.frozen = on; }

  /** Draws one frame. Tests and the picture maker call this directly. */
  step(dt: number) {
    const { stage, u } = this, { camera } = stage; if (!this.frozen) this.time += dt; sea.uTime.value = this.time;
    const i = Math.min(ORDER.length - 2, Math.max(0, Math.floor(u))), f = u - i, depth = mix(DEPTHS[i]!, DEPTHS[i + 1]!, f < 0 ? 0 : f);
    setDepth(Math.max(0, depth)); sea.uSurface.value = 3.1; sea.uFog.value = mix(0.034, 0.026, ease(0, 300, depth)); sea.uSpark.value.w = 0; sea.uFlood.value = 0;
    camera.position.set(0, -APART * u, this.far); camera.rotation.set(0.70 * (1 - ease(0, 0.62, u)) - (this.narrow ? 0.20 : 0.15) * ease(13.35, 13.9, u), 0, 0); camera.updateMatrixWorld();

    // The lamp follows the pointer. On a phone with no finger on it, or before the mouse moves, it wanders around by itself.
    const wide = this.high * camera.aspect, idle = this.time < this.guide || this.time - this.pointerAt > (this.o.touch ? 2.2 : 1e9) || this.pointerAt < 0, near = Math.round(u), s0 = this.stops[near], home = s0?.group.position;
    const tour = this.time < this.guide ? 1.7 : 0.55, sx = idle ? ((home?.x ?? 0) + Math.sin(this.time * tour) * (this.narrow ? 1.1 : 1.9)) / (wide * 0.5) : this.pointer.x, sy = idle ? ((home ? home.y : camera.position.y) - camera.position.y + 0.35 + Math.cos(this.time * tour * 0.78) * 0.9) / (this.high * 0.5) : this.pointer.y;
    let gx = sx * wide * 0.5, gy = sy * this.high * 0.5, gz = 2.7; const floor = s0?.floor;
    if (floor !== undefined && home) { // where the pointer lands on the sea floor
      const ray = this.ray.set(sx, idle ? -0.25 + 0.25 * Math.sin(this.time * tour * 0.56) : sy, 0.5).unproject(camera).sub(camera.position).normalize(), k = Math.min(22, Math.max(4, (home.y + floor - camera.position.y) / Math.min(-0.05, ray.y)));
      gx = ray.x * k; gy = home.y + floor - camera.position.y + 1.25; gz = Math.max(-8, Math.min(5, this.far + ray.z * k + 0.3));
    }
    const px = this.lamp.x, py = this.lamp.y - camera.position.y, k = idle ? 2.2 : 13; this.lamp.x = follow(px, gx, k, dt); this.lamp.y = camera.position.y + follow(py, gy, k, dt); this.lamp.z = follow(this.lamp.z, gz, k, dt);
    const v = Math.hypot(this.lamp.x - px, this.lamp.y - camera.position.y - py) / Math.max(dt, 1e-3); this.speed = follow(this.speed, idle ? v * 0.5 : v, 9, dt);
    const wx = this.wake.x, wy = this.wake.y; this.wake.x = follow(wx, this.lamp.x, 5, dt); this.wake.y = follow(wy, this.lamp.y - camera.position.y, 5, dt);
    const cap = (a: number) => Math.max(-7, Math.min(7, a)); sea.uWake.value.set(this.wake.x, this.wake.y + camera.position.y, cap((this.wake.x - wx) / Math.max(dt, 1e-3)), cap((this.wake.y - wy) / Math.max(dt, 1e-3)));
    if (idle && depth < 150) sea.uWake.value.set(99, 0, 0, 0);
    const strength = ease(70, 250, depth) * mix(0.95, s0?.lamp ?? (near === 0 ? 0 : 0.95), 1 - ease(0.18, 0.6, Math.abs(u - near))); sea.uLampOn.value = follow(sea.uLampOn.value, Math.max(strength, depth < 150 ? (s0?.lamp ?? 0) : 0) * (this.one >= 0 ? 1.5 : 1), 4, dt); sea.uLamp.value.copy(this.lamp);
    sea.uTouch.value.set(this.lamp.x, this.lamp.y, 0, this.speed);

    this.stops.forEach((s, j) => {
      if (!s) return; const off = u - j, seen = Math.abs(off) < 0.72 && this.done.has(j); s.group.visible = seen; if (!seen) return;
      if (this.one >= 0) { const q = this.spin; q.y += q.vy * dt; q.x = Math.max(-0.7, Math.min(0.7, q.x + q.vx * dt)); q.vx *= Math.exp(-dt * 3); q.vy *= Math.exp(-dt * 2); s.group.rotation.set(q.x, q.y, 0); }
      s.step(this.facts(s, off));
    });
    // The cup: in your hand at the surface, then on its line in the corner, then back in your hand.
    if (this.cup) { const away = ease(0.02, 0.55, u), high = this.high, now = shrink(depth), n = this.narrow, drop = (u - this.lastU) / Math.max(dt, 1e-3); this.lastU = u; this.swing = follow(this.swing, Math.max(-1, Math.min(1, drop * 0.5)) + Math.sin(this.time * 0.7) * 0.05, 3, dt);
    const big = n ? 1.75 : 2.5, x0 = n ? wide * 0.19 : wide * 0.235, y0 = n ? high * 0.085 : -high * 0.02, x1 = wide * 0.5 - (n ? 0.62 : 0.95), y1 = -high * 0.5 + (n ? 0.86 : 0.98), out = this.finale, x = mix(mix(x0, x1, away), n ? 0 : wide * 0.235, out), y = mix(mix(y0, y1, away) + Math.sin(this.time * 0.8) * 0.05, n ? high * 0.19 : 0, out), size = mix(mix(big, n ? 0.84 : 1.02, away), big, out), close = mix(1, 0.24, ease(0.0, 0.7, u)), at = new Vector3(x * close, y * close, -this.far * close).applyMatrix4(camera.matrixWorld); // held nearer the eye on the way down, so that nothing gets in front of it
    this.cup.set(at, size * close, now, this.swing * (1 - out), out * 0.9, this.time); this.cup.group.quaternion.copy(camera.quaternion);
    this.cup.group.visible = !this.still; }

    stage.glow = mix(0.07, 0.13, ease(100, 500, depth)); stage.dark = mix(0.10, 0.30, ease(50, 600, depth)); stage.render();
    if (!this.keep) for (const p of [this.bubbles, this.sparks, this.smoke]) p.sent();
    this.sound?.depth(depth);
    this.o.onFrame?.({ depth, stop: near, end: this.finale > 0.4, lamp: { x: (this.lamp.x / wide + 0.5), y: 0.5 - (this.lamp.y - camera.position.y) / this.high, on: sea.uLampOn.value } });
  }
  private facts(s: Stop, off: number): Tick {
    const g = s.group; g.updateWorldMatrix(true, false); return { dt: Math.max(1e-4, this.time - (this.seenAt.get(s.id) ?? this.time - 0.016)), time: this.stamp(s.id), offset: off, near: 1 - ease(0.12, 0.68, Math.abs(off)), narrow: this.narrow, end: this.finale > 0.2, alone: this.one >= 0, wide: (this.high * this.stage.camera.aspect) / 14.7, lamp: g.worldToLocal(new Vector3(this.lamp.x, this.lamp.y, s.floor === undefined ? g.position.z : this.lamp.z)), speed: this.speed, held: this.held, bubbles: this.bubbles, sparks: this.sparks, sound: this.sound, met: () => this.o.onMet?.(s.id) };
  }
  private readonly seenAt = new Map<string, number>();
  private stamp(id: string) { this.seenAt.set(id, this.time); return this.time; }

  /** Gives the single animal a push, or turns it by hand. */
  push(y: number, x: number) { this.spin.vy += y; this.spin.vx += x; }
  turn(dx: number, dy: number) { const q = this.spin; q.y += dx * 0.008; q.x = Math.max(-0.7, Math.min(0.7, q.x + dy * 0.004)); q.vy = dx * 0.16; }

  /** Is this point of the screen on the cup? */
  onCup(x: number, y: number) { if (!this.cup) return false; const p = this.cup.group.position.clone().project(this.stage.camera), h = (this.cup.group.scale.x / this.high) * (this.far / this.cup.group.position.distanceTo(this.stage.camera.position)); return this.cup.group.visible && Math.abs(y - (0.5 - p.y / 2)) < h * 0.6 && Math.abs(x - (p.x / 2 + 0.5)) * this.stage.camera.aspect < h * 0.55; }

  point(x: number, y: number) {
    const a = x * 2 - 1, b = 1 - y * 2; if (Math.hypot(a - this.pointer.x, b - this.pointer.y) > 0.06) this.guide = -1;
    this.pointer.set(a, b); this.pointerAt = this.time;
  }
  hold(on: boolean) { this.held = on; if (on) this.pointerAt = this.time; }
  /** A tap somewhere on the page, or a press of the button for a stop. */
  touch(id?: string) {
    const j = id ? ORDER.indexOf(id as StopId) : Math.round(this.u), s = this.stops[j]; if (!s || !this.done.has(j) || Math.abs(this.u - j) > 0.5) return;
    if (id) this.guide = this.time + 7; // the button also takes the lamp for a walk over the animal, for people without a mouse
    const t = this.facts(s, this.u - j), wide = this.high * this.stage.camera.aspect, g = s.group;
    s.touch?.(id ? null : s.floor !== undefined ? t.lamp : g.worldToLocal(new Vector3(this.pointer.x * wide * 0.5, this.stage.camera.position.y + this.pointer.y * this.high * 0.5, g.position.z)), t);
  }
  /** For still pictures: no cup, no readouts. */
  pose(u: number, still: boolean, lamp?: [number, number]) { this.u = u; this.lastU = u; this.still = still; if (lamp) { this.point(...lamp); } }

  private adapt(ms: number) {
    if (ms > 400) return; this.late.push(ms); if (this.late.length < 40) return; const t = this.late.sort((a, b) => a - b)[24]!; this.late = [];
    if (t > 24 && this.level < LEVELS.length - 1) { this.level++; this.calm = -12; this.resize(); } else if (t < 17.8) { if (++this.calm > 8 && this.level > 0) { this.level--; this.calm = -40; this.resize(); } } else this.calm = Math.min(this.calm, 0);
  }
  dispose() { this.stopped = true; cancelAnimationFrame(this.raf); this.stage.scene.traverse((m) => { if (m instanceof Mesh || m instanceof Points) m.geometry.dispose(); }); this.stage.dispose(); }
}
export { ORDER, DEPTHS, type StopId };
