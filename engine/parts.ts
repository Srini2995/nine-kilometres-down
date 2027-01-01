import { BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector2, Vector3, type IUniform, type ShaderMaterialParameters } from "three";
import { over, paint } from "./stage";

/** Repeatable randomness, so the sea looks the same on every visit. */
export function random(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Moves towards a target at the same speed whatever the frame rate. */
export const follow = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);

/** A flat grid of (u, v, id), repeated `copies` times. Shaders turn it into bells, tubes and ribbons. */
export function grid(nu: number, nv: number, copies = 1, ring = false) {
  const g = new BufferGeometry(), w = nu + 1, n = w * (nv + 1), p = new Float32Array(n * copies * 3), idx: number[] = [];
  for (let c = 0; c < copies; c++) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.set([i / nu, j / nv, c], (c * n + j * w + i) * 3);
  for (let c = 0; c < copies; c++) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = c * n + j * w + i; idx.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
  g.setAttribute("position", new BufferAttribute(p, 3)); g.setIndex(p.length / 3 > 65535 ? new BufferAttribute(new Uint32Array(idx), 1) : new BufferAttribute(new Uint16Array(idx), 1));
  void ring;
  return g;
}
export function repeat(g: BufferGeometry, attributes: Record<string, [Float32Array, number]>) {
  const q = new InstancedBufferGeometry();
  for (const k of Object.keys(g.attributes)) q.setAttribute(k, g.getAttribute(k) as BufferAttribute);
  q.setIndex(g.index); q.setDrawRange(g.drawRange.start, g.drawRange.count);
  for (const [k, [a, n]] of Object.entries(attributes)) { q.setAttribute(k, new InstancedBufferAttribute(a, n)); q.instanceCount = a.length / n; }
  return q;
}

/** Gentle hills: the same smooth noise every time for the same source of randomness. */
export function relief(r: () => number) {
  const table = Array.from({ length: 4096 }, () => r()), cell = (x: number, y: number) => table[((x & 63) * 64 + (y & 63)) & 4095]!, soft = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = soft(x - i), b = soft(y - j); return mix(mix(cell(i, j), cell(i + 1, j), a), mix(cell(i, j + 1), cell(i + 1, j + 1), a), b); };
}
/** A sea floor. `height` is worked out here once, so that everything else can stand on it. */
export function seabed(height: (x: number, z: number) => number, wide: number, near: number, far: number, nu: number, nv: number, look: string) {
  const g = grid(nu, nv), p = g.getAttribute("position") as BufferAttribute, N = new Float32Array(p.count * 3), e = 0.05;
  for (let i = 0; i < p.count; i++) { const x = (p.getX(i) - 0.5) * wide, z = near - p.getY(i) ** 1.35 * (near - far), y = height(x, z), a = height(x + e, z) - y, b = height(x, z + e) - y, l = Math.hypot(a, e, b); p.setXYZ(i, x, y, z); N.set([-a / l, e / l, -b / l], i * 3); }
  g.setAttribute("normal", new BufferAttribute(N, 3));
  const m = new Mesh(g, paint(`in vec3 position, normal; out vec3 vP, vN, vQ; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vQ = position; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`, `in vec3 vP, vN, vQ; ${look}`, {}, { side: DoubleSide }));
  m.frustumCulled = false; return m;
}

/** Any surface given as shape(u, v, id), with its normal worked out from its neighbours. */
export function surface(g: BufferGeometry, shape: string, look: string, uniforms: Record<string, IUniform> = {}, more: ShaderMaterialParameters = {}, extra = "") {
  const m = new Mesh(g, paint(/* glsl */ `in vec3 position; out vec3 vP, vN, vU; out float vK; ${extra}
    ${shape}
    void main() {
      vec2 q = position.xy; float id = position.z, e = 0.004; vec3 p = shape(q, id);
      vec3 a = shape(q + vec2(e, 0.0), id) - shape(q - vec2(e, 0.0), id), b = shape(q + vec2(0.0, e), id) - shape(q - vec2(0.0, e), id);
      vec4 w = modelMatrix * vec4(p, 1.0); w.xyz = pushed(w.xyz, q, id); vP = w.xyz; vN = mat3(modelMatrix) * cross(a, b); if (dot(vN, vN) < 1e-14) vN = vec3(0.0, 1.0, 0.0); vU = vec3(q, id); vK = 0.0;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`, `in vec3 vP, vN, vU; in float vK; ${look}`, uniforms, { side: DoubleSide, ...more }));
  m.frustumCulled = false;
  return m;
}
export const NOPUSH = `vec3 pushed(vec3 w, vec2 q, float id) { return w; }`;

/** Round arms and stems along curve(s, id), as thick as thick(s, id). u runs along, v around. */
export function tubes(count: number, along: number, around: number, curve: string, look: string, uniforms: Record<string, IUniform> = {}, more: ShaderMaterialParameters = {}) {
  return surface(grid(along, around, count), /* glsl */ `${curve}
    ${/pushed\(/.test(curve) ? "" : NOPUSH}
    vec3 shape(vec2 q, float id) {
      float s = clamp(q.x, 0.0, 1.0), a = q.y * 6.28318531; vec3 c = curve(s, id), t = normalize(curve(s + 0.01, id) - curve(s - 0.01, id));
      vec3 x = normalize(cross(t, vec3(0.13, 0.21, 0.97))), y = cross(t, x);
      return c + (x * cos(a) + y * sin(a)) * thick(s, id);
    }`, look, uniforms, more);
}

/** Threads too thin to need a round shape: ribbons that always face you, never thinner than a pixel. */
export function threads(count: number, along: number, curve: string, look: string, uniforms: Record<string, IUniform> = {}) {
  return fibres(grid(1, along, count), curve, look, uniforms, { ...over });
}
/** The same for any geometry, so each of a thousand worms can have its own. `set` runs at the end of the vertex shader. */
export function fibres(g: BufferGeometry, curve: string, look: string, uniforms: Record<string, IUniform> = {}, more: ShaderMaterialParameters = {}, extra = "", set = "", into = "") {
  const m = new Mesh(g, paint(/* glsl */ `in vec3 position; out vec3 vP, vN, vU; out float vK; ${extra}
    ${curve}
    void main() {
      float s = position.y, id = position.z; vec3 a = (modelMatrix * vec4(curve(s, id), 1.0)).xyz, b = (modelMatrix * vec4(curve(s + 0.015, id), 1.0)).xyz;
      vec3 v = normalize(uCam - a), x = normalize(cross(b - a, v)); float scale = length(modelMatrix[0].xyz), w = thick(s, id) * scale, least = length(uCam - a) / (projectionMatrix[1][1] * uRes.y) * 1.3;
      vK = clamp(w / least, 0.0, 1.0); a += x * (position.x - 0.5) * 2.0 * max(w, least); vP = a; vN = normalize(v + x * (position.x - 0.5) * 1.6); vU = vec3(position.x, s, id); ${set}
      gl_Position = projectionMatrix * viewMatrix * vec4(a, 1.0);
    }`, `in vec3 vP, vN, vU; in float vK; ${into} ${look}`, uniforms, { side: DoubleSide, ...more }));
  m.frustumCulled = false; m.renderOrder = more.transparent ? 3 : 0;
  return m;
}

/** A ring of numbers that fade: where the visitor has touched lately. */
export const spot = () => ({ value: new Vector3(0, 0, -99) });
export { Vector2 };
