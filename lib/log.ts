"use client";
import { useSyncExternalStore } from "react";

/** Which stops this visitor has played with. Kept in their own browser and nowhere else. */
const KEY = "nkd-met", EVENT = "nkd-met", NONE: readonly string[] = [];
let kept: readonly string[] | null = null;
const read = () => { if (!kept) try { kept = JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]; } catch { kept = NONE; } return kept!; };

export function met(stop: string) {
  if (read().includes(stop)) return;
  kept = [...read(), stop];
  try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* private window: it lasts until the page closes */ }
  dispatchEvent(new Event(EVENT));
}
export function forget() { kept = NONE; try { localStorage.removeItem(KEY); } catch { /* nothing was kept */ } dispatchEvent(new Event(EVENT)); }
export const useMet = () => useSyncExternalStore((f) => { addEventListener(EVENT, f); return () => removeEventListener(EVENT, f); }, read, () => NONE);
