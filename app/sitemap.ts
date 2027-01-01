import type { MetadataRoute } from "next";
import { ANIMALS } from "@/content/animals";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/guide", "/made", ...ANIMALS.map((a) => `/guide/${a.slug}`)].map((p) => ({ url: `${SITE.url}${p || "/"}`, lastModified: new Date("2027-01-01") }));
}
