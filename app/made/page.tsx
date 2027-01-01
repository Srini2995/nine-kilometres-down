import Link from "next/link";
import type { CSSProperties } from "react";
import { Foot } from "@/components/Foot";
import { Top } from "@/components/Top";
import { SOURCES } from "@/content/animals";
import { meta, SITE } from "@/lib/site";

export const metadata = meta("/made", "What's real, and what isn't", "Which parts of Nine Kilometres Down are facts, which parts are liberties, where every fact comes from, and how the sea was built.");

export default function Made() {
  return (
    <>
      <Top />
      <main id="main" className="made">
        <h1 style={{ "--w": 118, "--h": 520 } as CSSProperties}>What&rsquo;s real, and what isn&rsquo;t</h1>
        <section>
          <h2>Real</h2>
          <ul>
            <li>Every animal and alga, and the depth where you meet it. Where a species lives over a wide range, the stop is at one depth inside that range. Where the stop is a record, it is at the depth of the record.</li>
            <li>Every sentence of fact. Each one has its source next to it in the <Link href="/guide">field guide</Link>, and the sources are listed again below.</li>
            <li>The pressure on the gauge. It is worked out from the depth and the weight of sea water.</li>
            <li>The order in which colours disappear. The sea here takes away red first, then green, then blue, at rates based on clear ocean water.</li>
            <li>The cup. Ocean scientists really do this. NOAA sent down a 13.5 centimetre cup, and it came back from 5,000 metres 6.5 centimetres tall. That one measurement sets how much yours shrinks. The rest of the curve is our estimate.</li>
          </ul>
        </section>
        <section>
          <h2>Not real</h2>
          <ul>
            <li>The brightness. Your eyes get used to the dark here far better than they would in the sea, or there would be nothing to see after the first stop.</li>
            <li>The sizes. A barreleye is 15 centimetres long and a sperm whale is longer than a bus, but both have to fit on your screen.</li>
            <li>The company. These animals live in different oceans. No single dive could pass them all, and no dive is this fast.</li>
            <li>The pictures. Nothing here is a photograph. Every animal was sculpted in code, so small details will be wrong.</li>
            <li>The sounds. They are all made by your browser while you listen.</li>
            <li>A few sizes and depth ranges that have no source beside them. Those are commonly used estimates.</li>
          </ul>
        </section>
        <section>
          <h2>How it was built</h2>
          <p>The animals with solid bodies are sculpted in Python, as mathematical shapes that melt into each other, and saved as small files. The soft ones are formulas that your graphics card works out again for every frame. Jellies, tentacles, kelp, worms and the squid&rsquo;s arms have no fixed shape at all.</p>
          <p>The page around them is Next.js and React, with three.js to talk to the graphics card. It is built once and served as plain files. If your device can&rsquo;t keep up, the picture gets a little softer until it can.</p>
          <p>If you have asked your device for less motion, or it can&rsquo;t draw 3D, you get still pictures of every stop and all of the text. You can switch between the two at the top of the dive. Every interaction also has a button, so you don&rsquo;t need a mouse.</p>
          <p>Your cup and the list of animals you have met are kept in your browser. They are not sent anywhere, and there is no tracking on this site.</p>
          <p><a href={SITE.repo}>Read the code on GitHub</a></p>
        </section>
        <section>
          <h2>Sources</h2>
          <ul className="sources">{Object.values(SOURCES).map((s) => <li key={s.url}><a href={s.url}>{s.by}</a></li>)}</ul>
        </section>
      </main>
      <Foot />
    </>
  );
}
