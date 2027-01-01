import type { CSSProperties } from "react";
import { CupStudio } from "@/components/CupStudio";
import { Dive } from "@/components/Dive";
import { Foot } from "@/components/Foot";
import { JsonLd } from "@/components/JsonLd";
import { Still } from "@/components/Picture";
import { Souvenir } from "@/components/Souvenir";
import { Top } from "@/components/Top";
import { MARKS, SCENES } from "@/content/dive";
import { veil, width } from "@/lib/pressure";
import { metres, SITE } from "@/lib/site";
import { depthOf, ORDER } from "@/lib/stops";
import { passes } from "@/lib/travel";

/** Headlines are squeezed by the depth they stand at: wide and light near the surface, narrow and heavy in the trench. */
const squeeze = (depth: number) => { const w = width(depth); return { "--w": w, "--h": Math.round(340 + (150 - w) * 4.6) } as CSSProperties; };
const marks = MARKS.map((m) => ({ ...m, ...passes(m.depth) }));

export default function Home() {
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: SITE.url, description: SITE.description, inLanguage: "en", author: { "@type": "Person", ...SITE.author } }} />
      <Top dive />
      <Dive />
      <main id="main" className="dive">
        <section className="stop hero" data-stop="surface" data-tone="shallow" aria-labelledby="title">
          <span id="surface" className="anchor" />
          <div className="still"><Still id="surface" eager alt="Looking up from under a small boat. Sunlight comes through the waves, and a foam cup hangs on a line." /></div>
          <div className="words">
            <h1 id="title"><span style={squeeze(0)}>Nine</span> <span style={squeeze(900)}>Kilometres</span> <span style={squeeze(9533)}>Down</span></h1>
            <p>You have a lamp, and a foam cup on a line. Everything you&rsquo;ll meet on the way down is real, and at the bottom there is a garden.</p>
            <div className="acts"><a className="main" href="#kelp">Start sinking</a><button type="button" data-draw>Draw on your cup</button></div>
          </div>
        </section>

        {SCENES.map((s) => {
          const depth = depthOf(s.id), i = ORDER.indexOf(s.id);
          return (
            <section key={s.id} className="stop" data-stop={s.id} data-tone={depth < 42 ? "shallow" : "deep"} style={{ "--veil": veil(depth) } as CSSProperties} aria-labelledby={`${s.id}-title`}>
              <span id={s.id} className="anchor" />
              <div className="still"><Still id={s.id} alt={s.alt} /></div>
              <div className="words">
                <h2 id={`${s.id}-title`} style={squeeze(depth)}>{s.title}</h2>
                <p className="depth">{metres(depth)}</p>
                <p className="text">{s.text}</p>
                <div className="ask"><button type="button" className="main" data-touch={s.id}>{s.button}</button><p><span className="mouse">{s.ask}</span><span className="finger">{s.askTouch ?? s.ask}</span></p></div>
                <div aria-live="polite" className="answer"><p>{s.answer}</p></div>
              </div>
              {marks.filter((m) => m.section === i).map((m) => <p key={m.depth} className="pass" style={{ top: `${(m.part * 100).toFixed(2)}%` }}><span><b>{metres(m.depth)}</b> {m.say}</span></p>)}
            </section>
          );
        })}

        <section className="stop end" data-stop="end" data-tone="deep" aria-labelledby="end-title">
          <div className="words">
            <h2 id="end-title" style={squeeze(9533)}>Now look at your cup</h2>
            <p>It was as tall as the pale outline when you let go of it. Foam is mostly air, and the sea has squeezed the air out. Scientists send down cups like this one as souvenirs.</p>
            <Souvenir />
          </div>
        </section>
      </main>
      <Foot />
      <CupStudio />
    </>
  );
}
