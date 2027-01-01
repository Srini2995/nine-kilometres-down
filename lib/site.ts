import type { Metadata } from "next";

const host = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
export const SITE = {
  url: host.replace(/\/$/, ""),
  name: "Nine Kilometres Down",
  title: "Nine Kilometres Down. A dive to the deepest garden on Earth",
  description: "Take a lamp and a foam cup from the surface to 9,533 metres, and meet the real animals that live on the way. Touch the jellies, find a whale by its echo, and see what grows at the bottom.",
  repo: "https://github.com/Srini2995/nine-kilometres-down",
  author: { name: "Srini", url: "https://github.com/Srini2995" },
};

/** Title, description, address and share picture for a page, in one place so that none can be forgotten. */
export function meta(path: string, title: string, description: string): Metadata {
  return {
    title, description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE.name, type: "website", locale: "en_GB", images: [{ url: "/social.jpg", width: 1200, height: 630, alt: "A field of red tubeworms on a dark sea floor, and the words Nine Kilometres Down" }] },
    twitter: { card: "summary_large_image", title, description, images: ["/social.jpg"] },
  };
}
export const metres = (n: number) => `${n.toLocaleString("en-GB")} m`;
