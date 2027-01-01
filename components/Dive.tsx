"use client";
import { useEffect, useRef } from "react";
import type { Dive as Engine } from "@/engine/dive";
import type { Sound } from "@/engine/sound";
import { ANIMALS } from "@/content/animals";
import { drawing, watch } from "@/lib/cup";
import { met } from "@/lib/log";
import { atmospheres, veil, width } from "@/lib/pressure";
import { DEPTHS, ORDER } from "@/lib/stops";

const root = () => document.documentElement;
const busy = (t: EventTarget | null) => t instanceof Element && !!t.closest("a, button, input, dialog, label, summary");

/** The sea behind the page. Everything it does can also be read, and every interaction also has a button. */
export function Dive() {
  const canvas = useRef<HTMLCanvasElement>(null), number = useRef<HTMLSpanElement>(null), press = useRef<HTMLSpanElement>(null), ruler = useRef<HTMLOListElement>(null);

  useEffect(() => {
    let dive: Engine | null = null, sound: Sound | null = null, off: (() => void)[] = [], gone = false, starting = false;
    const on = <K extends keyof WindowEventMap>(k: K | string, f: (e: never) => void, o?: AddEventListenerOptions) => { addEventListener(k, f as EventListener, o); off.push(() => removeEventListener(k, f as EventListener, o)); };

    const stop = () => { off.forEach((f) => f()); off = []; dive?.dispose(); dive = null; sound?.close(); sound = null; root().removeAttribute("data-ready"); root().style.removeProperty("--veil"); root().dataset.tone = "shallow"; };
    const giveUp = (why: unknown) => { console.warn("Showing still pictures instead:", why); stop(); root().dataset.mode = "still"; dispatchEvent(new Event("nkd-mode")); };

    async function begin() {
      if (starting || dive || root().dataset.mode !== "live") return; starting = true; root().dataset.tone = "shallow";
      try {
        const { Dive: E } = await import("@/engine/dive");
        if (gone || root().dataset.mode !== "live") return;
        const touch = matchMedia("(pointer: coarse)").matches, sections = [...document.querySelectorAll<HTMLElement>("[data-stop]")], marks = [...(ruler.current?.children ?? [])];
        let shown = -1, squeezed = -1, here = -1, tone = "", ended = false;
        // A new canvas each time: one that has lost its graphics context can't be used again.
        const c = canvas.current!.cloneNode() as HTMLCanvasElement; canvas.current!.replaceWith(c); canvas.current = c;
        const d = (dive = new E({
          canvas: c, drawing: drawing(), touch,
          onMet: (id) => { met(id); const s = sections.find((x) => x.dataset.stop === id); if (s && !s.dataset.met) s.dataset.met = "yes"; },
          onFrame: (f) => {
            const m = Math.round(f.depth);
            if (m !== shown) {
              shown = m; number.current!.textContent = m.toLocaleString("en-GB"); press.current!.textContent = Math.round(atmospheres(f.depth)).toLocaleString("en-GB");
              const w = width(f.depth); if (w !== squeezed) { squeezed = w; number.current!.style.fontVariationSettings = `"wdth" ${w}, "wght" ${Math.round(340 + (150 - w) * 4.4)}`; }
              const t = f.depth < 45 ? "shallow" : "deep"; if (t !== tone) { tone = t; root().dataset.tone = t; }
            }
            if (f.end !== ended) { ended = f.end; root().toggleAttribute("data-end", f.end); }
            if (f.stop !== here) { here = f.stop; root().style.setProperty("--veil", veil(DEPTHS[here]!)); root().toggleAttribute("data-top", here === 0); marks.forEach((x, i) => x.toggleAttribute("data-here", i === here)); document.querySelector('meta[name="theme-color"]')?.setAttribute("content", here < 2 ? "#5cb9d2" : here < 4 ? "#1a86b4" : here < 6 ? "#02104a" : "#000000"); }
            if (root().dataset.ready !== "yes") requestAnimationFrame(() => { if (dive) root().dataset.ready = "yes"; });
          },
        }));
        const layout = () => { d.layout(sections.map((s) => ({ top: s.offsetTop, height: s.offsetHeight }))); d.resize(); };
        layout();
        const watcher = new ResizeObserver(layout); watcher.observe(document.body); watcher.observe(c); off.push(() => watcher.disconnect());
        off.push(watch(() => { d.cup!.picture.needsUpdate = true; }));

        const at = (e: { clientX: number; clientY: number }) => d.point(e.clientX / innerWidth, e.clientY / innerHeight);
        let down: { x: number; y: number; t: number } | null = null;
        on("pointermove", (e: PointerEvent) => { if (e.pointerType !== "touch") at(e); }, { passive: true });
        // Touch events keep coming while the page scrolls, so the lamp stays under the finger.
        for (const k of ["touchstart", "touchmove"]) on(k, (e: TouchEvent) => { const t = e.touches[0]; if (t) at(t); }, { passive: true });
        on("pointerdown", (e: PointerEvent) => { down = busy(e.target) ? null : { x: e.clientX, y: e.clientY, t: e.timeStamp }; if (down && e.button === 0) { at(e); d.hold(true); } }, { passive: true });
        on("pointercancel", () => { down = null; d.hold(false); });
        on("pointerup", (e: PointerEvent) => {
          d.hold(false);
          if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12 && e.timeStamp - down.t < 600) { at(e); if (d.onCup(e.clientX / innerWidth, e.clientY / innerHeight)) dispatchEvent(new Event("nkd-draw")); else d.touch(); }
          down = null;
        }, { passive: true });
        on("click", (e: MouseEvent) => {
          const id = (e.target as Element | null)?.closest<HTMLElement>("[data-touch]")?.dataset.touch; if (!id) return;
          const i = ORDER.indexOf(id as (typeof ORDER)[number]);
          if (Math.abs(d.u - i) < 0.4) d.touch(id); else { document.getElementById(id)?.scrollIntoView({ behavior: "instant", block: "start" }); setTimeout(() => d.touch(id), 1100); }
        });
        on("nkd-sound", (e: CustomEvent<boolean>) => { void (async () => { if (e.detail) { if (!sound) sound = new (await import("@/engine/sound")).Sound(); sound.on(); d.sound = sound; } else { sound?.off(); } })(); });
        c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (dive) giveUp("the graphics card went away"); });
        d.start();
      } catch (e) { giveUp(e); } finally { starting = false; }
    }
    const change = () => { if (root().dataset.mode === "live") void begin(); else stop(); };
    addEventListener("nkd-mode", change);
    void begin();
    return () => { gone = true; removeEventListener("nkd-mode", change); stop(); };
  }, []);

  return (
    <>
      <div className="sea" aria-hidden="true"><canvas ref={canvas} /></div>
      <div className="gauge" aria-hidden="true"><p className="metres"><span ref={number}>0</span> m</p><p>pressure <span ref={press}>1</span>&times;</p></div>
      <nav className="ruler" aria-label="Jump to a depth">
        <ol ref={ruler}>{ORDER.map((id, i) => <li key={id}><a href={`#${id}`}><span>{id === "surface" ? "Surface" : id === "living" ? "Living light" : ANIMALS.find((a) => a.stop === id)?.name}, {DEPTHS[i]!.toLocaleString("en-GB")} m</span></a></li>)}</ol>
      </nav>
    </>
  );
}
