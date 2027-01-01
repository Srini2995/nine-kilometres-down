"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SCENES } from "@/content/dive";
import { useMet } from "@/lib/log";

/** The line along the top of every page. On the dive it also holds the sound and motion switches. */
export function Top({ dive = false }: { dive?: boolean }) {
  const met = useMet().filter((id) => SCENES.some((s) => s.id === id)).length, [sound, setSound] = useState(false), [still, setStill] = useState(false);
  useEffect(() => { const f = () => setStill(document.documentElement.dataset.mode !== "live"); f(); addEventListener("nkd-mode", f); return () => removeEventListener("nkd-mode", f); }, []);
  const hear = () => { const on = !sound; setSound(on); dispatchEvent(new CustomEvent("nkd-sound", { detail: on })); };
  const move = () => { const live = still; try { localStorage.setItem("nkd-mode", live ? "live" : "still"); } catch { /* it lasts until the page closes */ } document.documentElement.dataset.mode = live ? "live" : "still"; dispatchEvent(new Event("nkd-mode")); };
  return (
    <header className="top">
      <Link href="/" className="mark" aria-label="Nine Kilometres Down, start of the dive">Nine Kilometres Down</Link>
      <nav aria-label="Main">
        <Link href="/guide">Field guide{met > 0 && <span className="tally" aria-label={`, ${met} of ${SCENES.length} stops found`}>{met}/{SCENES.length}</span>}</Link>
        <Link href="/made" className="roomy">What&rsquo;s real</Link>
        {dive && <button type="button" className="switch sound" aria-pressed={sound} onClick={hear} disabled={still}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.500-4H4z" />{sound ? <path className="wave" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" /> : <path className="wave" d="M16 9.500l5 5M21 9.500l-5 5" />}</svg><span className="hidden">Sound</span></button>}
        {dive && <button type="button" className="switch motion" aria-pressed={!still} onClick={move}><svg viewBox="0 0 24 24" aria-hidden="true">{still ? <path d="M8 5.500v13l10.500-6.500z" /> : <path d="M7 5.500h3.500v13H7zM13.500 5.500H17v13h-3.500z" />}</svg><span className="hidden">Motion</span></button>}
      </nav>
    </header>
  );
}
