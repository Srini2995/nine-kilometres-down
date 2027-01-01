"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { at } from "@/content/animals";
import { SCENES } from "@/content/dive";
import { drawing, paintCup, watch } from "@/lib/cup";
import { useMet } from "@/lib/log";
import { shrink } from "@/lib/pressure";
import { depthOf, ORDER, type StopId } from "@/lib/stops";

const W = 1080, H = 1350, TOP = 210, END = 1225;
const LOSS = [0.34, 0.052, 0.0307];
/** Depth to height on the picture. A straight scale would put nine of the stops in the first centimetre. */
const down = (m: number) => TOP + (END - TOP) * (Math.log10(1 + m / 30) / Math.log10(1 + 9533 / 30));

/** The picture people take home: the same cup before and after, and everyone they met on the way. */
function picture(c: HTMLCanvasElement, met: readonly string[]) {
  const g = c.getContext("2d")!, css = getComputedStyle(document.documentElement), show = css.getPropertyValue("--display") || "sans-serif", text = css.getPropertyValue("--text") || "sans-serif";
  c.width = W; c.height = H;
  const sea = g.createLinearGradient(0, TOP, 0, END);
  for (let i = 0; i <= 24; i++) { const m = 30 * (10 ** ((i / 24) * Math.log10(1 + 9533 / 30)) - 1), [r, a, b] = LOSS.map((k) => Math.exp(-k * m * 0.22)) as [number, number, number]; sea.addColorStop(i / 24, `rgb(${Math.round(104 * r)},${Math.round(196 * a ** 1.15)},${Math.round(216 * b)})`); }
  g.fillStyle = sea; g.fillRect(0, 0, W, H);
  g.fillStyle = "#052b40"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `800 76px ${show}`; g.fillText("Nine Kilometres Down", 70, 128);
  g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 3; g.beginPath(); g.moveTo(96, TOP); g.lineTo(96, END); g.stroke();
  let last = -99;
  for (const id of ORDER.slice(1)) {
    const y = down(depthOf(id as StopId)), known = met.includes(id), names = at(id).map((a) => a.name).join(", ") || "Living light";
    g.fillStyle = known ? (y < 470 ? "#04283b" : "#ffffff") : "rgba(255,255,255,.5)"; g.fillRect(84, y - 2, known ? 40 : 24, 4);
    if (!known) continue; last = Math.max(y, last + 36); // stops that are close together get their names spread out
    g.font = `500 27px ${text}`; g.fillText(`${names}, ${depthOf(id as StopId).toLocaleString("en-GB")} m`, 142, last + 9);
  }
  const big = 330, small = big * shrink(9533);
  g.textAlign = "center"; paintCup(g, 830, TOP + 60 + big, big); g.fillStyle = "#ffffff"; g.font = `600 30px ${text}`; g.fillText("before", 830, TOP + 110 + big);
  paintCup(g, 830, END - 50, small, 1); g.fillStyle = "#ffffff"; g.fillText("after 9,533 m", 830, END);
  g.textAlign = "left"; g.font = `400 26px ${text}`; g.fillStyle = "rgba(255,255,255,.75)"; g.fillText(location.host, 70, H - 48);
}

export function Souvenir() {
  const met = useMet(), view = useRef<HTMLCanvasElement>(null), [said, setSaid] = useState("");
  const known = SCENES.filter((s) => met.includes(s.id)), left = SCENES.filter((s) => !met.includes(s.id));
  useEffect(() => { const again = () => { if (view.current) picture(view.current, met); }; void document.fonts.ready.then(again); drawing(); return watch(again); }, [met]);
  async function save() {
    const c = view.current!; picture(c, met);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png")); if (!blob) return setSaid("Your browser would not make the picture. A screenshot works too.");
    const file = new File([blob], "my-cup-9533-m.png", { type: "image/png" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === "AbortError") return; } }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); setSaid("Saved to your downloads.");
  }
  return (
    <>
      <div className="acts"><button type="button" className="main" onClick={save}>Save the picture</button><button type="button" data-draw>Draw another cup</button></div>
      <p className="said" role="status">{said}</p>
      <canvas ref={view} className="card" width={W} height={H} role="img" aria-label="Your foam cup before and after the dive, next to a scale of everything you met" />
      <p className="crew">{known.length === 0 ? "You sank past everyone without touching them." : known.length === SCENES.length ? "You met everyone." : `You met ${known.length} of ${SCENES.length}.`}
        {left.length > 0 && <> Still waiting for you: {left.slice(0, 3).map((s, i) => <span key={s.id}>{i > 0 && ", "}<a href={`#${s.id}`}>{at(s.id)[0]?.name ?? "the living light"}</a></span>)}{left.length > 3 && `, and ${left.length - 3} more`}.</>}</p>
      <p><Link href="/guide">Read about all of them in the field guide</Link></p>
    </>
  );
}
