import { ANIMALS, SOURCES } from "@/content/animals";
import { metres, SITE } from "@/lib/site";
import { depthOf } from "@/lib/stops";

export const dynamic = "force-static";
/** The whole site as plain text, for programs that read instead of look. */
export function GET() {
  const body = [`# ${SITE.name}`, "", `> ${SITE.description}`, "", "## Field guide", "", ...ANIMALS.flatMap((a) => [`### ${a.name} (${a.latin}), ${metres(depthOf(a.stop))}`, "", `${SITE.url}/guide/${a.slug}`, "", ...a.facts.map((f) => `- ${f.say} (${f.from.map((s) => SOURCES[s].url).join(", ")})`), ""])].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
