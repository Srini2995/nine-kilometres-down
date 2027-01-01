import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment, type CSSProperties } from "react";
import { Foot } from "@/components/Foot";
import { JsonLd } from "@/components/JsonLd";
import { Portrait } from "@/components/Picture";
import { Range } from "@/components/Range";
import { Specimen } from "@/components/Specimen";
import { Top } from "@/components/Top";
import { animal, ANIMALS, SOURCES } from "@/content/animals";
import { width } from "@/lib/pressure";
import { meta, metres, SITE } from "@/lib/site";
import { depthOf } from "@/lib/stops";

interface Props { params: Promise<{ slug: string }> }
export const dynamicParams = false;
export const generateStaticParams = () => ANIMALS.map((a) => ({ slug: a.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = animal((await params).slug); if (!a) return {};
  return meta(`/guide/${a.slug}`, `${a.name} (${a.latin})`, `${a.line} ${a.facts[0]!.say}`);
}
/** These fill the whole view, so there is no other side to see. */
const FLAT = new Set(["coralline-alga", "giant-kelp", "trench-tubeworm", "giant-tubeworm", "pacific-sardine", "sperm-whale"]);

export default async function Page({ params }: Props) {
  const a = animal((await params).slug); if (!a) notFound();
  const i = ANIMALS.indexOf(a), above = ANIMALS[i - 1], below = ANIMALS[i + 1], d = depthOf(a.stop), w = width(d), shallow = d < 42;
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: `${a.name}: ${a.line}`, about: { "@type": "Thing", name: a.name, alternateName: a.latin }, mainEntityOfPage: `${SITE.url}/guide/${a.slug}`, author: { "@type": "Person", ...SITE.author }, citation: [...new Set(a.facts.flatMap((f) => f.from))].map((s) => SOURCES[s].url) }} />
      <Top />
      <main id="main" className="entry" data-tone={shallow ? "shallow" : "deep"}>
        <div className="view">
          <Portrait id={a.slug} alt={`Drawing of ${a.name.toLowerCase()}, ${metres(d)} down.`} sizes="max(100vw, 134vh)" eager />
          <Specimen id={a.slug === "giant-squid" ? "giant-squid" : a.stop} name={a.name} turns={!FLAT.has(a.slug)} />
          <header><h1 style={{ "--w": w, "--h": Math.round(340 + (150 - w) * 4.6) } as CSSProperties}>{a.name}</h1><p><i lang="la">{a.latin}</i></p></header>
        </div>
        <div className="sheet">
          <div className="facts">
            <p className="lead">{a.line}</p>
            <ul>{a.facts.map((f) => <li key={f.say}>{f.say} <small>{f.from.map((s, k) => <Fragment key={s}>{k > 0 && ", "}<a href={SOURCES[s].url}>{SOURCES[s].by}</a></Fragment>)}</small></li>)}</ul>
            <h2>Where the drawing cheats</h2>
            <p>{a.drawn}</p>
          </div>
          <div className="where">
            <dl><div><dt>What it is</dt><dd>{a.kind}</dd></div><div><dt>Size</dt><dd>{a.size}</dd></div><div><dt>Known from</dt><dd>{metres(a.range[0])} to {metres(a.range[1])}</dd></div><div><dt>On the dive</dt><dd><Link href={`/#${a.stop}`}>{metres(d)}</Link></dd></div></dl>
            <Range animal={a} />
          </div>
        </div>
        <nav className="next" aria-label="Other animals">
          {above ? <Link href={`/guide/${above.slug}`}><span>Above it</span>{above.name}</Link> : <Link href="/"><span>Above it</span>The surface</Link>}
          {below ? <Link href={`/guide/${below.slug}`}><span>Below it</span>{below.name}</Link> : <Link href="/guide"><span>Below it</span>Nothing we know of yet</Link>}
        </nav>
      </main>
      <Foot />
    </>
  );
}
