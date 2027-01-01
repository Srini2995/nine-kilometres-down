import { expect, it } from "vitest";
import { LEVELS, Quality } from "@/lib/quality";

/** Runs a pretend device for a while: `speed` says how long a frame takes at a level. */
const run = (q: Quality, speed: (pixels: number) => number, seconds: number) => { for (let t = 0; t < seconds * 1000;) { const ms = speed(LEVELS[q.level]! ** 2); t += ms; q.frame(ms); } return q.level; };

it("leaves a fast device at full sharpness", () => expect(run(new Quality(), () => 8.3, 60)).toBe(0));
it("lowers the sharpness when that makes things faster", () => expect(run(new Quality(), (px) => Math.max(16.7, 45 * px), 60)).toBeGreaterThan(0));
it("does not blur a device that is held at 30 frames a second", () => expect(run(new Quality(), () => 33.3, 12)).toBe(0));
it("climbs back to full sharpness after a slow start", () => { const q = new Quality(1); run(q, () => 8.3, 30); expect(q.level).toBe(0); });
it("climbs at 30 frames a second as well, once it knows that is the limit", () => { const q = new Quality(1); run(q, () => 33.3, 60); expect(q.level).toBe(0); });
it("still reacts when a scene is too heavy for a device with a limit", () => { const q = new Quality(); run(q, () => 33.3, 12); expect(run(q, (px) => Math.max(33.3, 80 * px), 20)).toBeGreaterThan(0); });
