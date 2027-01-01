import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, Points, Vector3, type IUniform, type RawShaderMaterial } from "three";
import { over, paint } from "./stage";

export interface Model { geometry: BufferGeometry; solid: number; sheet: number; glass: number; low: Vector3; size: Vector3 }

const kept = new Map<string, Promise<Model>>();
export let base = "";
export const setBase = (b: string) => { base = b; };

/** Loads a sculpture made by sculpt/animals.py. */
export function load(name: string): Promise<Model> {
  let m = kept.get(name);
  if (!m) kept.set(name, (m = fetch(`${base}/models/${name}.bin`).then(async (r) => {
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return unpack(await new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  })));
  return m;
}

function unpack(buffer: ArrayBuffer): Model {
  const h = new DataView(buffer), u = (i: number) => h.getUint32(i * 4, true), f = (i: number) => h.getFloat32(i * 4, true);
  const count = u(0), [solid, sheet, glass] = [u(1), u(2), u(3)], start = 44, bytes = new Uint8Array(buffer), g = new BufferGeometry();
  const place = new Uint16Array(count * 3), normal = new Int8Array(count * 4), skin = new Uint8Array(count * 4), more = new Uint8Array(count * 4);
  for (let i = 0; i < count; i++) {
    const o = start + i * 16;
    for (let k = 0; k < 3; k++) { place[i * 3 + k] = h.getUint16(o + k * 2, true); normal[i * 4 + k] = h.getInt8(o + 8 + k); skin[i * 4 + k] = bytes[o + 12 + k]!; }
    more[i * 4] = bytes[o + 11]!; more[i * 4 + 1] = bytes[o + 15]!; more[i * 4 + 2] = bytes[o + 7]!; more[i * 4 + 3] = bytes[o + 6]!;
  }
  g.setAttribute("position", new BufferAttribute(place, 3, true));
  g.setAttribute("normal", new BufferAttribute(normal, 4, true));
  g.setAttribute("aSkin", new BufferAttribute(skin, 4, true));
  g.setAttribute("aMore", new BufferAttribute(more, 4, true));
  const at = start + count * 16, n = solid + sheet + glass;
  if (n) g.setIndex(new BufferAttribute(u(4) ? new Uint32Array(buffer.slice(at, at + n * 4)) : new Uint16Array(buffer.slice(at, at + n * 2)), 1));
  const low = new Vector3(f(5), f(6), f(7));
  return { geometry: g, solid, sheet, glass, low, size: new Vector3(f(8), f(9), f(10)).sub(low) };
}

const BODY_V = (deform: string) => /* glsl */ `
in vec3 position; in vec4 normal; in vec4 aSkin; in vec4 aMore;
uniform vec3 uLow, uSize;
out vec3 vP, vN, vSkin; out vec3 vMore; flat out float vPart; out vec3 vQ;
${deform}
void main() {
  vec3 p = position * uSize + uLow, n = normal.xyz; float part = floor(aMore.w * 255.0 + 0.5);
  vQ = p; vMore = aMore.xyz; vSkin = aSkin.rgb * aSkin.rgb; vPart = part;
  deform(p, n, part, aMore.x, aMore.y);
  vec4 w = modelMatrix * vec4(p, 1.0);
  vP = w.xyz; vN = mat3(modelMatrix) * n;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const BODY_F = (glowing: string) => /* glsl */ `
uniform mat4 modelMatrix;
in vec3 vP, vN, vSkin, vMore, vQ; flat in float vPart;
uniform float uSoft, uShow;
${glowing}
void main() {
  vec3 V = normalize(uCam - vP), N = normalize(vN); if (!gl_FrontFacing) N = -N;
  #ifdef SHEET
    // A fin: clear skin stretched over fine rays. vMore.x runs across them, vMore.y out along them.
    float ray = mix(0.42, pow(abs(cos(vMore.x * RAYS * 3.14159)), 5.0), CRISP), edge = smoothstep(1.0, 0.94, vMore.y), rim = pow(1.0 - abs(dot(N, V)), 2.0);
    float a = mix(0.26, 0.72, ray) * mix(1.0, 0.45, vMore.y) * edge + rim * 0.22 * edge;
    vec3 c = lit(vP, N, V, vSkin * (0.75 + 0.7 * ray), 1.0, 0.9, 0.4);
    c += glowing(vQ, N, V, vPart); a *= uShow;
    o = vec4(through(c, vP) * a, a);
  #elif defined(GLASS)
    float rim = pow(1.0 - abs(dot(N, V)), 3.0); vec3 L = normalize(uLamp - vP), H = normalize(L + V);
    float d = length(uLamp - vP), shine = pow(max(dot(N, H), 0.0), 190.0) * 6.0 + pow(max(dot(N, H), 0.0), 22.0) * 0.10;
    vec3 c = lampColour(d) * (shine + rim * 0.10) + (uUp * 0.5 + uHaze) * rim * 0.9; float a = (rim * 0.34 + 0.035) * uShow;
    o = vec4(through(c * uShow, vP), a);
  #else
    vec3 skin = vSkin;
    #ifdef ROUGH
      // Stone is rough at every size, so the grain is added here instead of in the model. It is worked out in three dimensions, so it never stretches.
      vec4 g = stone(vQ * 2.6); vec3 lean = mat3(modelMatrix) * g.yzw / length(modelMatrix[0].xyz); N = normalize(N - ROUGH * 0.62 * (lean - dot(lean, N) * N)); skin *= 0.45 + 1.15 * g.x;
    #else
      if (vMore.z < 0.93 && vPart < 1.5 || vPart > 3.5) { vec4 a = slope(vQ * 21.0), b = slope(vQ * 5.3 + 7.0); vec3 lean = mat3(modelMatrix) * (a.yzw * 0.045 + b.yzw * 0.030) / length(modelMatrix[0].xyz); N = normalize(N - (lean - dot(lean, N) * N)); skin *= 0.74 + 0.22 * a.x + 0.30 * b.x; }
    #endif
    vec3 c = lit(vP, N, V, skin, vMore.x, vMore.y * uSoft, vMore.z) + glowing(vQ, N, V, vPart);
    if (vMore.z > 0.93 && vPart != 2.0) { float f = max(dot(N, V), 0.0); c += lampColour(length(uLamp - vP)) * (smoothstep(0.955, 0.975, dot(N, normalize(V + vec3(-0.45, 0.75, 0.0)))) * 0.55 + 0.05 * pow(1.0 - f, 3.0)); } // the lamp, seen in a wet eye
    o = vec4(through(c, vP), 1.0);
  #endif
}`;

export const STILL = `void deform(inout vec3 p, inout vec3 n, float part, float ao, float thin) {}`;
/** A wave running down a fish from nose to tail, growing as it goes. */
export const SWIM = /* glsl */ `
uniform vec4 uSwim; // size, waves along the body, phase, where the head ends
void deform(inout vec3 p, inout vec3 n, float part, float ao, float thin) {
  float s = (uSwim.w - p.x), k = clamp(s / uSize.x, 0.0, 1.0), a = uSwim.x * k * k, w = s * uSwim.y - uSwim.z;
  float dz = a * sin(w), slope = -a * uSwim.y * cos(w) - uSwim.x * 2.0 * k / uSize.x * sin(w);
  p.z += dz; n = normalize(vec3(n.x - slope * n.z, n.y, n.z + slope * n.x));
}`;
export const DARK = `vec3 glowing(vec3 q, vec3 n, vec3 v, float part) { return vec3(0.0); }`;

export interface Look { deform?: string; glowing?: string; uniforms?: Record<string, IUniform>; soft?: number; rays?: number; crisp?: number; rough?: number }

/** A sculpture with its skin, fins and glass parts, ready to put in the sea. */
export class Creature extends Group {
  readonly materials: RawShaderMaterial[] = [];
  readonly uniforms: Record<string, IUniform>;
  constructor(m: Model, look: Look = {}) {
    super();
    this.uniforms = { uLow: { value: m.low }, uSize: { value: m.size }, uSoft: { value: look.soft ?? 1 }, uShow: { value: 1 }, ...look.uniforms };
    const v = BODY_V(look.deform ?? STILL), f = BODY_F(look.glowing ?? DARK);
    let from = 0;
    for (const [n, kind] of [[m.solid, ""], [m.sheet, "SHEET"], [m.glass, "GLASS"]] as const) {
      if (n) {
        const g = new BufferGeometry();
        for (const k of ["position", "normal", "aSkin", "aMore"]) g.setAttribute(k, m.geometry.getAttribute(k));
        g.setIndex(m.geometry.index);
        g.setDrawRange(from, n);
        const mat = paint(v, f, this.uniforms, { side: DoubleSide, defines: kind ? { [kind]: 1, RAYS: (look.rays ?? 14).toFixed(1), CRISP: (look.crisp ?? 1).toFixed(2) } : look.rough ? { ROUGH: look.rough.toFixed(2) } : {}, ...(kind ? over : {}) });
        const mesh = new Mesh(g, mat);
        mesh.frustumCulled = false;
        mesh.renderOrder = kind === "GLASS" ? 4 : kind ? 3 : 0;
        this.materials.push(mat);
        this.add(mesh);
      }
      from += n;
    }
  }
}
export { Points };
