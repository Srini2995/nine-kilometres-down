"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { changed, drawing, INKS, keep, line, restart, TALL, WIDE, write } from "@/lib/cup";

type Ink = keyof typeof INKS;

/** Where you draw on the foam cup. Opens from any button with data-draw, or from the cup itself. */
export function CupStudio() {
  const box = useRef<HTMLDialogElement>(null), board = useRef<HTMLCanvasElement>(null), past = useRef<ImageData[]>([]), [ink, setInk] = useState<Ink>("blue"), [name, setName] = useState(""), [steps, setSteps] = useState(0);
  const show = useCallback(() => { const g = board.current?.getContext("2d"); if (!g) return; g.clearRect(0, 0, WIDE, TALL); g.drawImage(drawing(), 0, 0); }, []);
  const remember = () => { past.current.push(drawing().getContext("2d")!.getImageData(0, 0, WIDE, TALL)); if (past.current.length > 12) past.current.shift(); setSteps(past.current.length); };
  const done = () => { keep(); changed(); show(); };

  useEffect(() => {
    const open = () => { show(); if (!box.current?.open) box.current?.showModal(); }, click = (e: MouseEvent) => { if ((e.target as Element | null)?.closest("[data-draw]")) open(); };
    addEventListener("nkd-draw", open); addEventListener("click", click);
    return () => { removeEventListener("nkd-draw", open); removeEventListener("click", click); };
  }, [show]);

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return; const c = e.currentTarget; c.setPointerCapture(e.pointerId); remember();
    const g = drawing().getContext("2d")!, before = past.current.at(-1)!, r = c.getBoundingClientRect(), points: [number, number][] = [], spot = (x: { clientX: number; clientY: number }) => points.push([((x.clientX - r.left) / r.width) * WIDE, ((x.clientY - r.top) / r.height) * TALL]);
    const again = () => { g.putImageData(before, 0, 0); line(g, points, INKS[ink], 18); changed(); show(); };
    spot(e); again();
    const move = (m: PointerEvent) => { for (const x of m.getCoalescedEvents?.() ?? [m]) spot(x); again(); }, up = () => { c.removeEventListener("pointermove", move); c.removeEventListener("pointerup", up); c.removeEventListener("pointercancel", up); done(); };
    c.addEventListener("pointermove", move); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
  };
  const undo = () => { const p = past.current.pop(); if (p) { drawing().getContext("2d")!.putImageData(p, 0, 0); setSteps(past.current.length); done(); } };
  const clear = () => { remember(); restart(true); done(); };
  const letter = (e: React.FormEvent) => { e.preventDefault(); const t = name.trim(); if (!t) return; remember(); write(drawing().getContext("2d")!, t, INKS[ink], 130); setName(""); done(); };

  return (
    <dialog ref={box} className="studio" aria-labelledby="studio-title" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div>
        <h2 id="studio-title">Draw on your cup</h2>
        <p>Scientists do this before a cup goes down with their instruments. Yours stays in this browser.</p>
        <canvas ref={board} width={WIDE} height={TALL} onPointerDown={draw} role="img" aria-label="The side of a foam cup. Draw on it with a mouse or a finger, or write on it with the field below." />
        <div className="pens">
          <fieldset><legend className="hidden">Pen colour</legend>{(Object.keys(INKS) as Ink[]).map((k) => <label key={k} style={{ "--ink": INKS[k] } as React.CSSProperties}><input type="radio" name="ink" checked={ink === k} onChange={() => setInk(k)} /><span className="hidden">{k}</span></label>)}</fieldset>
          <button type="button" onClick={undo} disabled={!steps}>Undo</button>
          <button type="button" onClick={clear}>Start with a clean cup</button>
        </div>
        <form onSubmit={letter}>
          <label htmlFor="cup-name">Write something</label>
          <input id="cup-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoComplete="off" />
          <button type="submit">Write it</button>
        </form>
        <button type="button" className="main" onClick={() => box.current?.close()}>Done</button>
      </div>
    </dialog>
  );
}
