"use client";
/** The drawing on the foam cup. One canvas, shared by the dive, the drawing board and the picture you take home. */
export const WIDE = 1050, TALL = 780;
export const INKS = { blue: "#1453c4", red: "#cf2a1d", green: "#0c7a4a", black: "#1a232c" } as const;
const KEY = "nkd-cup";
let canvas: HTMLCanvasElement | null = null;
const watchers = new Set<() => void>();

export function drawing(): HTMLCanvasElement {
  if (canvas) return canvas;
  canvas = document.createElement("canvas"); canvas.width = WIDE; canvas.height = TALL;
  sample(canvas);
  try {
    const kept = localStorage.getItem(KEY);
    if (kept?.startsWith("data:image/png;base64,")) { const i = new Image(); i.onload = () => { const g = canvas!.getContext("2d")!; g.clearRect(0, 0, WIDE, TALL); g.drawImage(i, 0, 0); changed(); }; i.src = kept; }
  } catch { /* nothing kept */ }
  return canvas;
}
export const changed = () => watchers.forEach((f) => f());
export const watch = (f: () => void) => { watchers.add(f); return () => { watchers.delete(f); }; };
export function keep() { try { localStorage.setItem(KEY, drawing().toDataURL("image/png")); } catch { /* it lasts until the page closes */ } }

type Point = [number, number];
/** A felt-tip line: round ends, and smooth through its points. */
export function line(g: CanvasRenderingContext2D, points: Point[], ink: string, width: number) {
  if (!points.length) return;
  g.strokeStyle = g.fillStyle = ink; g.lineWidth = width; g.lineCap = g.lineJoin = "round";
  g.beginPath();
  if (points.length < 3) { g.arc(points[0]![0], points[0]![1], width / 2, 0, 7); g.fill(); return; }
  g.moveTo(...points[0]!);
  for (let i = 1; i < points.length - 1; i++) g.quadraticCurveTo(...points[i]!, (points[i]![0] + points[i + 1]![0]) / 2, (points[i]![1] + points[i + 1]![1]) / 2);
  g.lineTo(...points.at(-1)!); g.stroke();
}
export function write(g: CanvasRenderingContext2D, text: string, ink: string, y = 250) {
  let size = 170; const font = () => { g.font = `600 ${size}px "Comic Sans MS", "Bradley Hand", "Segoe Print", "Marker Felt", var(--text), sans-serif`.replace("var(--text), ", ""); };
  font(); while (size > 40 && g.measureText(text).width > WIDE * 0.66) { size -= 6; font(); }
  g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, WIDE / 2, y);
}

/** What is on the cup before anybody draws on it: waves, a fish, and the boat it came from. */
function sample(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!, { blue, red } = INKS, w = 15;
  const wave = (y: number, k: number) => line(g, Array.from({ length: 41 }, (_, i) => [90 + i * 22, y + Math.sin(i * 0.95 + k) * 20 + Math.sin(i * 2.3) * 3] as Point), blue, w);
  wave(300, 0); wave(355, 0.6);
  line(g, [[430, 205], [438, 225], [460, 262], [500, 272], [560, 273], [604, 262], [628, 228], [634, 205]], red, w); line(g, [[424, 206], [480, 203], [560, 206], [640, 203]], red, w); line(g, [[530, 202], [531, 160], [530, 92]], red, w); line(g, [[534, 96], [570, 130], [598, 172], [536, 173]], red, w);
  const fish = Array.from({ length: 30 }, (_, i) => { const a = 0.42 + (i / 29) * (2 * Math.PI - 0.84); return [505 + Math.cos(a) * 128, 545 + Math.sin(a) * 66 + Math.sin(i) * 2] as Point; });
  line(g, [[700, 490], ...fish, [704, 606]], blue, w); line(g, [[700, 490], [690, 520], [684, 548], [692, 580], [704, 606]], blue, w); line(g, [[432, 528]], blue, 26); line(g, [[385, 566], [402, 574], [424, 571]], blue, w * 0.8);
  for (const [x, y, r] of [[330, 500, 15], [292, 452, 20], [322, 404, 11]] as const) line(g, Array.from({ length: 14 }, (_, i) => [x + Math.cos(i * 0.5) * r, y + Math.sin(i * 0.5) * r] as Point), blue, 9);
}
export function restart(blank: boolean) { const c = drawing(), g = c.getContext("2d")!; g.clearRect(0, 0, WIDE, TALL); if (!blank) sample(c); changed(); }

/** Draws the cup in flat pixels: thin upright slices of the drawing, squeezed towards the edges as on a real cup. */
export function paintCup(g: CanvasRenderingContext2D, x: number, bottom: number, tall: number, crush = 0) {
  const d = drawing(), top = tall * 0.50, base = tall * 0.352, y0 = bottom - tall, n = Math.ceil(top * 2);
  const at = (k: number, v: number) => { const dent = 1 + crush * (0.030 * Math.sin(k * 5 + v * 4) + 0.014 * Math.sin(k * 13 - v * 8)); return (base + (top - base) * v) * dent; };
  g.save(); g.translate(x, 0);
  for (let i = 0; i < n; i++) {
    const s = ((i + 0.5) / n) * 2 - 1, a = Math.asin(s), rows = 64, light = 0.70 + 0.30 * Math.cos(a - -0.55), u = (((a / Math.PI + 0.5) * WIDE) % WIDE + WIDE) % WIDE;
    for (let j = 0; j < rows; j++) {
      const v = 1 - (j + 0.5) / rows, r = at(s, v), bend = Math.cos(a) * tall * 0.035, cx = s * r, w = (r * 2) / n + 0.7, y = y0 + (j / rows) * tall * 0.985 + bend + tall * 0.015, h = tall / rows + 0.8;
      g.fillStyle = `rgb(${Math.round(244 * light)},${Math.round(246 * light)},${Math.round(242 * light)})`; g.fillRect(cx - w / 2, y, w, h);
      g.globalAlpha = 0.55 + 0.45 * light; g.drawImage(d, u, (j / rows) * TALL, WIDE / n / 2, TALL / rows, cx - w / 2, y, w, h); g.globalAlpha = 1;
    }
  }
  const r = at(0, 1); g.beginPath(); g.ellipse(0, y0 + tall * 0.018, r * 1.045, tall * 0.046, 0, 0, 7); g.fillStyle = "#fbfcf9"; g.fill(); g.beginPath(); g.ellipse(0, y0 + tall * 0.022, r * 0.955, tall * 0.036, 0, 0, 7); g.fillStyle = "#b9bfbc"; g.fill();
  g.restore();
}
