import {
  AddEquation, BufferAttribute, BufferGeometry, CustomBlending, GLSL3, HalfFloatType, LinearFilter, Mesh, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera,
  PerspectiveCamera, RawShaderMaterial, RGBAFormat, Scene, Vector2, WebGLRenderer, WebGLRenderTarget, type IUniform, type ShaderMaterialParameters, type Object3D, type Texture,
} from "three";
import { SAFE, sea, WATER } from "./water";

const FULL = `in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
/** Turns anything that is not a number into black, by looking at its bits: graphics cards are allowed to skip ordinary tests for it. */
const CLEAN = /* glsl */ `float sane(float x) { return (floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u ? 0.0 : clamp(x, 0.0, 6.0e4); } vec3 clean(vec3 c) { return vec3(sane(c.r), sane(c.g), sane(c.b)); }`;
const DOWN = /* glsl */ `precision highp float; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uFirst; ${CLEAN}
vec3 tap(vec2 p) { vec3 c = clean(texture(uTex, p).rgb); return uFirst > 0.5 ? c / (1.0 + max(c.r, max(c.g, c.b)) * 0.06) : c; }
void main() { vec2 p = gl_FragCoord.xy * uTexel, h = uTexel * 0.5; o = vec4(tap(p) * 0.25 + (tap(p + h) + tap(p - h) + tap(p + vec2(h.x, -h.y)) + tap(p + vec2(-h.x, h.y))) * 0.1875, 1.0); }`;
const UP = /* glsl */ `precision highp float; out vec4 o; uniform sampler2D uTex, uAdd; uniform vec2 uTexel, uSrc; uniform float uMix;
void main() { vec2 p = gl_FragCoord.xy * uTexel, d = uSrc; vec3 c = texture(uTex, p).rgb * 4.0;
c += (texture(uTex, p + vec2(d.x, 0)).rgb + texture(uTex, p - vec2(d.x, 0)).rgb + texture(uTex, p + vec2(0, d.y)).rgb + texture(uTex, p - vec2(0, d.y)).rgb) * 2.0;
c += texture(uTex, p + d).rgb + texture(uTex, p - d).rgb + texture(uTex, p + vec2(d.x, -d.y)).rgb + texture(uTex, p + vec2(-d.x, d.y)).rgb;
o = vec4(mix(texture(uAdd, p).rgb, c / 16.0, uMix), 1.0); }`;
const FINAL = /* glsl */ `precision highp float; out vec4 o; uniform sampler2D uTex, uBloom; uniform vec2 uRes; uniform float uGlow, uGrain, uSeed, uDark; ${CLEAN}
vec3 agx(vec3 c) {
  const mat3 i = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
  const mat3 u = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
  c = i * max(c, vec3(1e-10)); c = clamp((log2(c) + 12.47393) / 16.5, 0.0, 1.0); vec3 a = c * c, b = a * a;
  c = 15.5 * b * a - 40.14 * b * c + 31.96 * b - 6.868 * a * c + 0.4298 * a + 0.1191 * c - 0.00232;
  c = pow(max(c, 0.0), vec3(1.18)); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = l + (c - l) * 1.38;
  return clamp(u * c, 0.0, 1.0);
}
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 p = gl_FragCoord.xy / uRes, q = p - 0.5;
  vec3 c = mix(clean(texture(uTex, p).rgb), clean(texture(uBloom, p).rgb), uGlow);
  c *= 1.0 - uDark * smoothstep(0.35, 0.95, length(q * vec2(1.05, 0.95)));
  c = agx(c); c += (hash(gl_FragCoord.xy + uSeed) - 0.5) * uGrain;
  o = vec4(c, 1.0);
}`;

export const VERT = /* glsl */ `
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
`;
export const over = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor } as const;
export const glow = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor } as const;

/**
 * pow() of a number just below zero, and normalize() of nothing, have no answer. What comes out differs from one graphics card to
 * the next: some give zero, others give "not a number", and the glow smears that over half the screen. So no shader here calls them
 * directly. Each is swapped for a version in water.ts that always has an answer.
 */
export const safe = (glsl: string) => glsl.replace(/\bpow\s*\(/g, "pw(").replace(/\bnormalize\s*\(/g, "unit(");

/** A material that knows about the water. Write `void main()` for both halves; the shared code comes first. */
export function paint(vertexShader: string, fragmentShader: string, uniforms: Record<string, IUniform> = {}, more: ShaderMaterialParameters = {}) {
  return new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: SAFE + safe(WATER + VERT + vertexShader), fragmentShader: `${SAFE}${safe(`${WATER}\nout vec4 o;\n${fragmentShader}`)}`, uniforms: { ...sea, ...uniforms }, ...more });
}

/** Full-screen triangle. */
export function screen() {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
}

export class Stage {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(38, 1, 0.1, 90);
  glow = 0.10;
  grain = 0.022;
  dark = 0.15;
  private picture!: WebGLRenderTarget;
  private chain: WebGLRenderTarget[] = [];
  private back: WebGLRenderTarget[] = [];
  private readonly quad = new Mesh(screen());
  private readonly flat = new Scene();
  private readonly eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly down; private readonly up; private readonly final;
  readonly size = new Vector2();

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(1);
    this.renderer.autoClear = false;
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    this.quad.frustumCulled = false;
    this.flat.add(this.quad);
    const m = (fragmentShader: string, uniforms: Record<string, IUniform>) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: FULL, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    this.down = m(DOWN, { uTex: { value: null }, uTexel: { value: new Vector2() }, uFirst: { value: 0 } });
    this.up = m(UP, { uTex: { value: null }, uAdd: { value: null }, uTexel: { value: new Vector2() }, uSrc: { value: new Vector2() }, uMix: { value: 0.6 } });
    this.final = m(FINAL, { uTex: { value: null }, uBloom: { value: null }, uRes: { value: new Vector2() }, uGlow: { value: 0.1 }, uGrain: { value: 0.02 }, uSeed: { value: 0 }, uDark: { value: 0 } });
  }

  private target(w: number, h: number, samples = 0) {
    return new WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: samples > 0, samples, generateMipmaps: false });
  }

  /** Sizes are in real pixels. */
  resize(w: number, h: number, samples = 4) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    for (const t of [this.picture, ...this.chain, ...this.back]) t?.dispose();
    this.size.set(w, h);
    sea.uRes.value.set(w, h);
    this.renderer.setSize(w, h, false);
    this.picture = this.target(w, h, samples);
    this.chain = []; this.back = [];
    for (let i = 0, a = w / 2, b = h / 2; i < 6 && Math.min(a, b) > 4; i++, a /= 2, b /= 2) { this.chain.push(this.target(a, b)); if (i) this.back.push(this.target(a * 2, b * 2)); }
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private pass(m: RawShaderMaterial, to: WebGLRenderTarget | null) {
    this.quad.material = m;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.flat, this.eye);
  }

  /** Draws something once where nobody sees it. Graphics cards finish building a shader on its first real use, and that shows as a stutter. */
  warm(thing: Object3D) {
    const small = this.target(8, 8, 4), others = this.scene.children.filter((c) => c !== thing && c.visible), r = this.renderer;
    for (const o of others) o.visible = false;
    thing.visible = true; r.setRenderTarget(small); r.clear(true, true, false); r.render(this.scene, this.camera);
    for (const o of others) o.visible = true;
    small.dispose();
  }

  render() {
    const { renderer: r } = this;
    this.camera.updateMatrixWorld();
    sea.uUnproject.value.multiplyMatrices(this.camera.matrixWorld, this.camera.projectionMatrixInverse);
    sea.uCam.value.setFromMatrixPosition(this.camera.matrixWorld);
    r.setRenderTarget(this.picture);
    r.clear(true, true, false);
    r.render(this.scene, this.camera);
    let src: Texture = this.picture.texture;
    this.chain.forEach((t, i) => {
      const u = this.down.uniforms;
      u.uTex!.value = src; u.uFirst!.value = i ? 0 : 1; (u.uTexel!.value as Vector2).set(1 / t.width, 1 / t.height);
      this.pass(this.down, t); src = t.texture;
    });
    for (let i = this.chain.length - 1; i > 0; i--) {
      const u = this.up.uniforms, out = this.back[i - 1]!;
      u.uTex!.value = src; u.uAdd!.value = this.chain[i - 1]!.texture; u.uMix!.value = 0.6;
      (u.uTexel!.value as Vector2).set(1 / out.width, 1 / out.height); (u.uSrc!.value as Vector2).set(1 / this.chain[i]!.width, 1 / this.chain[i]!.height);
      this.pass(this.up, out); src = out.texture;
    }
    const f = this.final.uniforms;
    f.uTex!.value = this.picture.texture; f.uBloom!.value = src; (f.uRes!.value as Vector2).copy(this.size);
    f.uGlow!.value = this.glow; f.uGrain!.value = this.grain; f.uDark!.value = this.dark; f.uSeed!.value = (sea.uTime.value * 61.7) % 97;
    this.pass(this.final, null);
  }

  dispose() {
    for (const t of [this.picture, ...this.chain, ...this.back]) t?.dispose();
    this.renderer.dispose();
  }
}
