import { DEPTHS } from "./stops";

const LINGER = 0.94;
/** Turns even scrolling into sinking that slows down at each stop. Takes and returns 0 to 1 across one section. */
export const sink = (p: number) => p + (LINGER / (2 * Math.PI)) * Math.sin(2 * Math.PI * p);

/** Where on the page a depth goes by: which section, and how far down it (0 to 1), as the middle of the screen reaches it. */
export function passes(depth: number): { section: number; part: number } {
  let i = 0;
  while (i < DEPTHS.length - 2 && depth >= DEPTHS[i + 1]!) i++;
  const f = (depth - DEPTHS[i]!) / (DEPTHS[i + 1]! - DEPTHS[i]!), section = f < 0.5 ? i : i + 1, goal = f < 0.5 ? f + 0.5 : f - 0.5;
  let low = 0, high = 1;
  for (let k = 0; k < 40; k++) { const m = (low + high) / 2; if (sink(m) < goal) low = m; else high = m; }
  return { section, part: (low + high) / 2 };
}
