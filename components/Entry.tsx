"use client";
import { useMet } from "@/lib/log";

/** Says whether this visitor has found an animal yet. Empty until the page has looked in their browser. */
export function Found({ stop, hint }: { stop: string; hint: string }) {
  const met = useMet().includes(stop);
  return <p className="found" data-met={met || undefined}>{met ? "You have met" : hint}</p>;
}
