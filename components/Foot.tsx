import Link from "next/link";
import { SITE } from "@/lib/site";

export function Foot() {
  return (
    <footer className="foot">
      <p>Made by <a href={SITE.author.url}>{SITE.author.name}</a> in Bengaluru, a long way from any trench.</p>
      <nav aria-label="Footer"><Link href="/">The dive</Link><Link href="/guide">Field guide</Link><Link href="/made">What&rsquo;s real</Link><a href={SITE.repo}>Code</a></nav>
    </footer>
  );
}
