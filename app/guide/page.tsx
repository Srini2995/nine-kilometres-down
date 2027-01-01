import Link from "next/link";
import type { CSSProperties } from "react";
import { Found } from "@/components/Entry";
import { Foot } from "@/components/Foot";
import { JsonLd } from "@/components/JsonLd";
import { Portrait } from "@/components/Picture";
import { Top } from "@/components/Top";
import { ANIMALS } from "@/content/animals";
import { width } from "@/lib/pressure";
import { meta, metres, SITE } from "@/lib/site";
import { depthOf } from "@/lib/stops";

const title = "Field guide to fourteen animals of the deep", description = "Every living thing you meet on the dive, from kelp at 12 metres to tubeworms at 9,533: what it is, where it lives, how we know, and a model that you can turn.";
export const metadata = meta("/guide", title, description);

export default function Guide() {
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: title, itemListElement: ANIMALS.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.name, url: `${SITE.url}/guide/${a.slug}` })) }} />
      <Top />
      <main id="main" className="guide">
        <header><h1 style={{ "--w": 132, "--h": 420 } as CSSProperties}>Field guide</h1><p>Everything you can meet on the way down, in the order you meet it. Two of these are algae, and none of them are plants.</p></header>
        <ol>
          {ANIMALS.map((a, i) => {
            const d = depthOf(a.stop), w = width(d);
            return (
              <li key={a.slug}>
                <Link href={`/guide/${a.slug}`}>
                  <Portrait id={a.slug} alt="" sizes="(max-width: 700px) 42vw, 300px" eager={i < 2} />
                  <div>
                    <h2 style={{ "--w": w, "--h": Math.round(340 + (150 - w) * 4.6) } as CSSProperties}>{a.name}</h2>
                    <p className="line">{a.line}</p>
                  </div>
                  <p className="deep">{metres(d)}</p>
                </Link>
                <Found stop={a.stop} hint={a.hint} />
              </li>
            );
          })}
        </ol>
      </main>
      <Foot />
    </>
  );
}
