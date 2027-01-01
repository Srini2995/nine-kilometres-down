import type { Animal } from "@/content/animals";
import { metres } from "@/lib/site";

const TALL = 420, DEEP = 9533, y = (m: number) => 14 + (m / DEEP) * (TALL - 28);
const LINES = [[0, "Surface"], [200, "Twilight zone begins"], [1000, "No sunlight below here"], [3800, "Average depth of the ocean"], [6000, "Only trenches below here"], [9533, "The deepest garden"]] as const;

/** Where an animal lives, on a true scale from the surface to the garden. */
export function Range({ animal: { name, range: [a, b] } }: { animal: Animal }) {
  return (
    <svg className="range" viewBox={`0 0 372 ${TALL}`} role="img" aria-label={`${name}: from ${metres(a)} to ${metres(b)}, on a scale that ends at ${metres(DEEP)}.`}>
      <defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6ccfe2" /><stop offset=".02" stopColor="#1f86ba" /><stop offset=".06" stopColor="#0a3f86" /><stop offset=".13" stopColor="#051a40" /><stop offset="1" stopColor="#01040c" /></linearGradient></defs>
      <rect x="0" y="14" width="76" height={TALL - 28} rx="6" fill="url(#sea)" stroke="currentColor" strokeOpacity=".35" />
      <rect x="22" y={y(a)} width="32" height={Math.max(5, y(b) - y(a))} rx={Math.min(8, Math.max(5, y(b) - y(a)) / 2)} fill="#ffdb98" />
      {LINES.map(([m, say], i) => <g key={m}><path d={`M76 ${y(m)}H92L104 ${Math.max(y(m), 16 + i * 25)}H112`} fill="none" stroke="currentColor" strokeOpacity=".5" /><text x="118" y={Math.max(y(m), 16 + i * 25) + 5} fill="currentColor">{m ? `${m.toLocaleString("en-GB")} m. ${say}` : say}</text></g>)}
    </svg>
  );
}
