"use client";
import { useEffect, useRef, useState } from "react";
import type { Dive } from "@/engine/dive";
import type { StopId } from "@/lib/stops";

/** One animal to look at from all sides. Drag to turn it, or use the arrow keys. The picture behind it is there from the start. */
export function Specimen({ id, name, turns }: { id: StopId | "giant-squid"; name: string; turns: boolean }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), dive = useRef<Dive | null>(null), [ready, setReady] = useState(false);

  useEffect(() => {
    let gone = false; const el = box.current!, c = canvas.current!;
    if (document.documentElement.dataset.mode !== "live") return;
    void (async () => {
      try {
        const { Dive: E } = await import("@/engine/dive"); if (gone) return;
        const d = (dive.current = new E({ canvas: c, touch: matchMedia("(pointer: coarse)").matches, only: id, onFrame: () => { if (!gone) setReady(true); } }));
        await d.prepare(d.home); if (gone) return d.dispose();
        d.start(); if (id === "garden" || id === "whale" || id === "alarm") setTimeout(() => d.touch(), 900);
      } catch (e) { console.warn("Showing the still picture instead:", e); setReady(false); }
    })();
    const size = new ResizeObserver(() => dive.current?.resize()); size.observe(el);
    return () => { gone = true; size.disconnect(); dive.current?.dispose(); dive.current = null; };
  }, [id]);

  const point = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); dive.current?.point((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  const last = useRef<{ x: number; y: number; t: number; far: number } | null>(null);
  const turn = (y: number, x: number) => { if (turns) dive.current?.push(y, x); };
  return (
    <div ref={box} className="specimen" data-ready={ready || undefined} tabIndex={ready && turns ? 0 : undefined} role={ready && turns ? "application" : undefined} aria-roledescription={ready && turns ? "model that turns" : undefined} aria-label={ready && turns ? `${name}. Use the left and right arrow keys to turn it.` : undefined}
      onKeyDown={(e) => { const k = { ArrowLeft: [-1.6, 0], ArrowRight: [1.6, 0], ArrowUp: [0, -0.8], ArrowDown: [0, 0.8] }[e.key]; if (k && turns) { e.preventDefault(); turn(k[0]!, k[1]!); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); dive.current?.touch(); } }}
      onPointerDown={(e) => { point(e); last.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, far: 0 }; if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { point(e); const l = last.current; if (!l) return; const dx = e.clientX - l.x, dy = e.clientY - l.y; l.far += Math.hypot(dx, dy); l.x = e.clientX; l.y = e.clientY; if (turns) dive.current?.turn(dx, dy); }}
      onPointerUp={() => { if (last.current && last.current.far < 8) dive.current?.touch(); last.current = null; }} onPointerCancel={() => { last.current = null; }}>
      <canvas ref={canvas} aria-hidden="true" />
      {ready && <p className="how" aria-hidden="true">{turns ? <><span className="mouse">Drag to turn it, click to touch it</span><span className="finger">Drag to turn it, tap to touch it</span></> : <><span className="mouse">Move your lamp over it, click to touch it</span><span className="finger">Drag your lamp over it, tap to touch it</span></>}</p>}
    </div>
  );
}
