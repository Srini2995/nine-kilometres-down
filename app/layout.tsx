import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";
import { meta, SITE } from "@/lib/site";

const anybody = localFont({ src: "./fonts/anybody.woff2", variable: "--display", weight: "100 900", declarations: [{ prop: "font-stretch", value: "50% 150%" }], display: "swap", preload: true });
const atkinson = localFont({ src: "./fonts/atkinson.woff2", variable: "--text", weight: "200 800", display: "swap", preload: true });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  ...meta("/", SITE.title, SITE.description),
  title: { default: SITE.title, template: `%s | ${SITE.name}` },
  applicationName: SITE.name,
  authors: [SITE.author],
};
export const viewport: Viewport = { themeColor: "#5cb9d2", colorScheme: "dark", viewportFit: "cover" };

// Decides before the first paint whether this visitor dives or looks at pictures, so that nothing jumps later.
const MODE = `(function(){var h=document.documentElement;h.dataset.tone=location.pathname==="/"?"shallow":"deep";try{var s=null;try{s=localStorage.getItem("nkd-mode")}catch(e){}var r=matchMedia("(prefers-reduced-motion: reduce)").matches,g=!!document.createElement("canvas").getContext("webgl2");h.dataset.mode=g&&(s?s==="live":!r)?"live":"still"}catch(e){h.dataset.mode="still"}})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" className={`${anybody.variable} ${atkinson.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: MODE }} /></head>
      <body>
        <a className="skip" href="#main">Skip to the content</a>
        {children}
      </body>
    </html>
  );
}
