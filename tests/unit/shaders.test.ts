import { Mesh, Points, type Object3D, type RawShaderMaterial } from "three";
import { expect, it } from "vitest";
import { angler, garden, living, octopus, snailfish, vent } from "@/engine/deep";
import { background, Puffs, snow } from "@/engine/drift";
import { crystal, kelp, ledge, sardines, surfaceStop } from "@/engine/shallow";
import { safe } from "@/engine/stage";
import { alarm, barreleye, comb, squid, whale } from "@/engine/twilight";
import { SAFE } from "@/engine/water";

// Some graphics cards answer pow(-0.1, 2.0) or normalize(vec3(0.0)) with "not a number", and the glow smears that into black blocks.
it("no shader calls the functions that can give back something that is not a number", () => {
  const smoke = new Puffs(4, "smoke"), things: Object3D[] = [background(), snow(4), smoke.mesh, new Puffs(4, "spark").mesh, new Puffs(4, "bubble").mesh, ...[surfaceStop(), kelp(true), crystal(), sardines(true), ledge(true), comb(), barreleye(), alarm(), squid(), whale(), angler(), vent(smoke, true), living(), octopus(), snailfish(), garden(true)].map((s) => s.group)];
  let seen = 0;
  for (const t of things) t.traverse((m) => {
    if (!(m instanceof Mesh || m instanceof Points)) return;
    const { vertexShader, fragmentShader } = m.material as RawShaderMaterial; seen++;
    for (const code of [vertexShader, fragmentShader]) { expect(code.startsWith(SAFE)).toBe(true); expect(code.slice(SAFE.length)).not.toMatch(/\b(pow|normalize)\s*\(/); }
  });
  expect(seen).toBeGreaterThan(30);
});
it("the safe versions replace every call, whatever the spacing", () => expect(safe("pow (a, b) + normalize(c) * depower(d)")).toBe("pw(a, b) + unit(c) * depower(d)"));
// Squaring with pow() is wrong as soon as the number drops below zero, and the safe version then gives zero.
it("nothing that can be negative is squared with pow()", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  for (const f of readdirSync("engine")) for (const m of readFileSync(`engine/${f}`, "utf8").matchAll(/pow\((.{0,60}?), 2\.0\)/g)) expect(m[1], f).toMatch(/^(1\.0 - abs\(|0\.5 \+ 0\.5|abs\(|max\(|x$)/);
});
