import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
export default function manifest(): MetadataRoute.Manifest { return { name: SITE.name, short_name: "Nine km Down", description: SITE.description, start_url: "/", display: "standalone", background_color: "#000000", theme_color: "#5cb9d2", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] }; }
