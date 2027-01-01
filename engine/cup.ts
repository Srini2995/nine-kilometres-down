import { CanvasTexture, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, RepeatWrapping, SRGBColorSpace, Vector2, Vector3 } from "three";
import { grid, NOPUSH, surface, threads } from "./parts";
import { over } from "./stage";
export { shrink } from "@/lib/pressure";

/** The foam cup that goes down with you. Its drawing is a canvas the visitor can change. */
export class Cup {
  readonly group = new Group();
  readonly picture: CanvasTexture;
  private readonly crush = { value: 0 };
  private readonly sway = { value: new Vector2() };
  private readonly ghost: Mesh;
  private readonly seen = { value: 0 };
  constructor(canvas: HTMLCanvasElement) {
    const t = (this.picture = new CanvasTexture(canvas)); t.wrapS = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 8; t.colorSpace = SRGBColorSpace;
    // Down the outside, over the rolled lip, then down the inside.
    const SIDE = `uniform float uCrush; vec2 side(float u) { float s, r, y; if (u < 0.06) { return vec2(u / 0.06 * 0.335, -0.5); } if (u < 0.60) { s = (u - 0.06) / 0.54; r = mix(0.345, 0.475, s); y = mix(-0.5, 0.455, s); } else if (u < 0.72) { s = (u - 0.60) / 0.12 * 3.14159; r = 0.475 + 0.030 * sin(s) - 0.016 * (1.0 - cos(s)) * 0.5; y = 0.455 + 0.022 * (1.0 - cos(s)) * 0.5 + 0.024 * sin(s); } else { s = (u - 0.72) / 0.28; r = mix(0.452, 0.30, s); y = mix(0.470, -0.46, s); } return vec2(r, y); }`;
    const SHAPE = `${SIDE} ${NOPUSH} vec3 shape(vec2 q, float id) { float a = q.y * 6.28318531; vec2 p = side(clamp(q.x, 0.0, 1.0)); float dent = uCrush * (0.030 * sin(a * 3.0 + p.y * 4.0) + 0.016 * sin(a * 7.0 - p.y * 9.0)); p.x *= 1.0 + dent; return vec3(sin(a) * p.x, p.y + uCrush * 0.018 * sin(a * 2.0 + 1.0), cos(a) * p.x); }`;
    const body = surface(grid(110, 96), SHAPE, /* glsl */ `uniform sampler2D uDraw; uniform float uCrush;
      vec2 beads(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + vec2(hash(i + g), hash(i + g + 17.3)) * 0.8 - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(sqrt(a), sqrt(b) - sqrt(a)); }
      void main() {
        vec3 V = normalize(uCam - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; float u = vU.x, k = mix(26.0, 46.0, uCrush); vec2 b = beads(vec2(vU.y * k * 2.6, u * k * 1.15)); float seam = smoothstep(0.0, 0.16, b.y);
        N = normalize(N + 0.16 * (1.0 - seam) * vec3(hash(floor(vU.xy * 90.0)) - 0.5, 0.3, 0.0)); vec3 k2 = vec3(0.93, 0.935, 0.92) * (0.90 + 0.10 * seam) * (0.97 + 0.05 * hash(floor(vec2(vU.y * k * 2.6, u * k * 1.15))));
        if (u > 0.06 && u < 0.60) { vec4 ink = texture(uDraw, vec2(vU.y * 2.0 + 0.5, (u - 0.06) / 0.54)); k2 = mix(k2, ink.rgb * (0.86 + 0.14 * seam), ink.a * (0.90 + 0.10 * seam)); }
        float in_ = smoothstep(0.72, 0.80, u); vec3 c = lit(vP, N, V, k2, mix(1.0, 0.55, in_), 0.38, 0.22) * mix(0.62, 1.0, smoothstep(0.0, 200.0, uDepth)) + k2 * vec3(1.0, 0.97, 0.92) * (0.050 + 0.34 * max(dot(N, normalize(vec3(-0.35, 0.55, 0.75))), 0.0)) * mix(0.62, 1.0, smoothstep(0.0, 500.0, uDepth)) * mix(4.2, 1.0, smoothstep(0.0, 110.0, uDepth));
        o = vec4(c, 1.0);
      }`, { uDraw: { value: t }, uCrush: this.crush });
    // The size it used to be.
    this.ghost = surface(grid(60, 96), SHAPE.replace("uniform float uCrush;", "const float uCrush = 0.0;"), `uniform float uSeen; void main() { vec3 V = normalize(uCam - vP), N = normalize(vN); float e = pow(1.0 - abs(dot(N, V)), 3.0) * uSeen; if (vU.x > 0.7) e *= 0.3; o = vec4(vec3(0.75, 0.92, 1.0) * e * 0.55, e * 0.2); }`, { uSeen: this.seen }, { ...over }); this.ghost.renderOrder = 8;
    const rope = threads(1, 60, `uniform vec2 uSway; vec3 curve(float s, float id) { float k = s * s; return vec3(-0.30 * (1.0 - s) * 0.0 + uSway.x * k * 2.2 + 0.05 * sin(s * 7.0 + uTime) * s, 0.46 + s * 9.0, uSway.y * k); } float thick(float s, float id) { return 0.010; }`, `void main() { float a = 0.75 * vK * smoothstep(1.0, 0.5, vU.y); o = vec4(vec3(0.72, 0.70, 0.62) * (0.10 + uUp * 0.5 + vec3(0.16) * smoothstep(60.0, 500.0, uDepth)) * a, a); }`, { uSway: this.sway });
    this.group.add(body, rope, this.ghost);
    this.group.traverse((m) => { if (m instanceof Mesh && m !== this.ghost) m.renderOrder = 8 + (m === rope ? 0 : 1); });
    this.body = body;
  }
  private readonly body: Mesh;
  /** `at` and `size` are in front of the camera. */
  set(at: Vector3, size: number, now: number, sway: number, ghost: number, time: number) {
    this.group.position.copy(at); this.group.scale.setScalar(size * now); this.ghost.scale.setScalar(1 / now); this.ghost.visible = ghost > 0.01; this.seen.value = ghost;
    this.crush.value = Math.min(1, (1 - now) * 1.55); this.sway.value.set(-sway, 0); this.body.rotation.set(0.10, Math.sin(time * 0.35) * 0.5 - 0.12, sway * 0.35 + Math.sin(time * 0.6) * 0.035); this.ghost.rotation.copy(this.body.rotation);
  }
}
export { DoubleSide };
