import Link from "next/link";
import type { CSSProperties } from "react";
import { Top } from "@/components/Top";

export const metadata = { title: "Nothing at this depth" };
export default function Missing() {
  return (
    <>
      <Top />
      <main id="main" className="lost"><h1 style={{ "--w": 50, "--h": 800 } as CSSProperties}>Nothing at this depth</h1><p>There is no page at this address. It may have moved, or the link may have a typing mistake in it.</p><div className="acts"><Link className="main" href="/">Back to the surface</Link><Link href="/guide">Field guide</Link></div></main>
    </>
  );
}
