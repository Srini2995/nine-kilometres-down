import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ANIMALS, SOURCES } from "@/content/animals";
import { MARKS, SCENES } from "@/content/dive";
import { atmospheres, shrink, veil, width } from "@/lib/pressure";
import { DEPTHS, depthOf, ORDER } from "@/lib/stops";
import { passes, sink } from "@/lib/travel";

describe("pressure", () => {
  it("is one atmosphere at the surface and about one more every ten metres", () => {
    expect(atmospheres(0)).toBe(1);
    expect(atmospheres(10)).toBeCloseTo(2, 1);
  });
  it("matches what the finders of the deepest fish said: about 800 times the surface", () => {
    expect(atmospheres(8336)).toBeGreaterThan(780);
    expect(atmospheres(8336)).toBeLessThan(860);
  });
  it("shrinks the cup as much as the one NOAA measured: 13.5 cm to 6.5 cm at 5,000 m", () => {
    expect(shrink(0)).toBe(1);
    expect(shrink(5000)).toBeCloseTo(6.5 / 13.5, 1);
  });
  it("only ever squeezes harder on the way down", () => {
    for (let m = 0; m < 9500; m += 50) {
      expect(shrink(m + 50)).toBeLessThan(shrink(m));
      expect(width(m + 50)).toBeLessThanOrEqual(width(m));
    }
    expect([width(0), width(9533)]).toEqual([150, 50]);
  });
  it("gives colours that CSS can read", () => {
    for (const d of DEPTHS) expect(veil(d)).toMatch(/^\d{1,3}, \d{1,3}, \d{1,3}$/);
  });
});

describe("the way down", () => {
  it("goes from the surface to the garden without ever going up", () => {
    expect(DEPTHS.length).toBe(ORDER.length);
    for (let i = 1; i < DEPTHS.length; i++) expect(DEPTHS[i]!).toBeGreaterThan(DEPTHS[i - 1]!);
  });
  it("slows down in the middle of each stop and never goes back", () => {
    for (let p = 0; p < 1; p += 0.01) expect(sink(p + 0.01)).toBeGreaterThan(sink(p));
    expect(sink(0.55) - sink(0.45)).toBeLessThan(0.02);
  });
  it("puts each line at the depth it talks about", () => {
    for (const { depth } of MARKS) {
      const { section, part } = passes(depth), u = section - 0.5 + sink(part), i = Math.floor(u);
      expect(Math.abs(DEPTHS[i]! + (u - i) * (DEPTHS[i + 1]! - DEPTHS[i]!) - depth)).toBeLessThan(1);
    }
  });
});

describe("the facts", () => {
  it("each have a source, and every source is used", () => {
    for (const a of ANIMALS) for (const f of a.facts) expect(f.from.length, f.say).toBeGreaterThan(0);
    // These two are not about one animal: living light in general, and the cup.
    const used = new Set<string>([...ANIMALS.flatMap((a) => a.facts.flatMap((f) => f.from)), "living", "cups"]);
    expect(Object.keys(SOURCES).filter((s) => !used.has(s))).toEqual([]);
  });
  it("put every animal at a depth inside its own range", () => {
    for (const a of ANIMALS) {
      expect(depthOf(a.stop), a.name).toBeGreaterThanOrEqual(a.range[0]);
      expect(depthOf(a.stop), a.name).toBeLessThanOrEqual(a.range[1]);
    }
  });
  it("cover every stop", () => expect(SCENES.map((s) => s.id)).toEqual(ORDER.slice(1)));
  it("have a file for every model the sea loads", () => {
    for (const m of ["sardine", "ledge", "boulder", "barreleye", "barreleye-eye", "squid", "whale", "angler", "smoker", "octopus", "snailfish"]) expect(existsSync(`public/models/${m}.bin`), m).toBe(true);
  });
});
