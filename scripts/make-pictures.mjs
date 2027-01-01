/**
 * Makes every still picture on the site, in the sizes that phones, tablets and computers need.
 *
 *     node scripts/make-pictures.mjs              draw everything again, then compress
 *     node scripts/make-pictures.mjs --encode     only compress the masters in .masters/
 *     node scripts/make-pictures.mjs kelp garden  draw just these again, then compress everything
 *
 * Phones get their own portrait pictures, not a slice cut from a wide one. AVIF is saved with 10 bits per colour,
 * because 8 show steps in dark water. WebP is the fallback for browsers that cannot read AVIF.
 * The folder is named after its contents, so browsers may keep a picture for ever and still get new ones at once.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import sharp from "sharp";

const SHAPES = {
  phone: { size: [1320, 2400], avif: [720, 1080, 1320], webp: [1080] },
  tall: { size: [1536, 2048], avif: [1024, 1536], webp: [1024] },
  wide: { size: [2560, 1440], avif: [1280, 1920, 2560], webp: [1600] },
  card: { size: [2048, 1536], avif: [480, 960, 2048], webp: [960] },
};
/** Where the lamp is (across, down), how many seconds go by first, and how long before the end the animal is touched. */
const STOPS = {
  surface: { lamp: [0.9, 0.9], seconds: 2 }, kelp: { lamp: [0.95, 0.95], seconds: 3 }, crystal: { lamp: [0.72, 0.42], seconds: 3, tap: 1.3 }, sardines: { lamp: [0.72, 0.42], seconds: 5 },
  ledge: { lamp: [0.72, 0.46], seconds: 3 }, comb: { lamp: [0.64, 0.38], seconds: 3.4 }, barreleye: { lamp: [0.64, 0.22], seconds: 5 }, alarm: { lamp: [0.8, 0.28], seconds: 9, tap: 5.9 },
  whale: { lamp: [0.45, 0.4], seconds: 3, tap: 2.0 }, angler: { lamp: [0.62, 0.72], seconds: 3.2 }, vent: { lamp: [0.58, 0.5], seconds: 7 }, living: { lamp: [0.72, 0.5], seconds: 5, tap: 1.0, stir: true },
  octopus: { lamp: [0.62, 0.34], seconds: 4.3 }, snailfish: { lamp: [0.56, 0.42], seconds: 8 }, garden: { lamp: [0.62, 0.66], seconds: 10, tap: 7 },
};
const PHONE = { ledge: [0.5, 0.3], comb: [0.34, 0.26], barreleye: [0.3, 0.12], alarm: [0.78, 0.24], angler: [0.5, 0.6], vent: [0.5, 0.36], octopus: [0.4, 0.28], snailfish: [0.24, 0.3], garden: [0.5, 0.5], crystal: [0.5, 0.3], living: [0.5, 0.35], sardines: [0.5, 0.3] };
/** Portraits for the field guide, each animal alone in the middle. */
const CARDS = {
  "giant-kelp": ["kelp", { lamp: [0.05, 0.95], seconds: 3 }], "crystal-jelly": ["crystal", { lamp: [0.5, 0.45], seconds: 3, tap: 1.3 }], "pacific-sardine": ["sardines", { lamp: [0.5, 0.5], seconds: 5 }], "coralline-alga": ["ledge", { lamp: [0.45, 0.45], seconds: 3 }],
  "comb-jelly": ["comb", { lamp: [0.36, 0.34], seconds: 3.4 }], barreleye: ["barreleye", { lamp: [0.42, 0.27], seconds: 5 }], atolla: ["alarm", { lamp: [0.78, 0.2], seconds: 4, tap: 1.9 }], "giant-squid": ["giant-squid", { lamp: [0.42, 0.34], seconds: 3.4 }],
  "sperm-whale": ["whale", { lamp: [0.3, 0.4], seconds: 3, tap: 2.1 }], "humpback-anglerfish": ["angler", { lamp: [0.4, 0.76], seconds: 3.2 }], "giant-tubeworm": ["vent", { lamp: [0.34, 0.42], seconds: 7 }], "dumbo-octopus": ["octopus", { lamp: [0.34, 0.3], seconds: 4.3 }],
  "deepest-snailfish": ["snailfish", { lamp: [0.2, 0.42], seconds: 7 }], "trench-tubeworm": ["garden", { lamp: [0.5, 0.6], seconds: 9, tap: 6.5 }],
};

const args = process.argv.slice(2), only = args.filter((a) => !a.startsWith("--"));
mkdirSync(".masters", { recursive: true });

if (!args.includes("--encode")) {
  await build({ entryPoints: ["scripts/stills-page.ts"], bundle: true, outfile: ".masters/page.js", format: "iife", define: { "process.env.NODE_ENV": '"production"' }, tsconfig: "tsconfig.json", logLevel: "error" });
  const server = http.createServer((q, r) => {
    if (q.url === "/") return r.setHeader("content-type", "text/html").end("<!doctype html><body><script src=/page.js></script>");
    const path = q.url === "/page.js" ? ".masters/page.js" : q.url.startsWith("/masters/") ? `.${q.url.slice(1)}` : q.url.startsWith("/fonts/") ? `app${q.url}` : `public${q.url}`;
    if (existsSync(path)) r.end(readFileSync(path));
    else r.writeHead(404).end();
  }).listen(4998);
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const shoot = async (file, id, pose, [w, h], alone) => {
    const page = await browser.newPage(), start = Date.now();
    page.on("pageerror", (e) => console.error(String(e)));
    page.setDefaultTimeout(0);
    await page.goto("http://localhost:4998/");
    writeFileSync(`.masters/${file}.png`, Buffer.from(await page.evaluate((a) => window.still(...a), [id, pose, w, h, alone]), "base64"));
    await page.close();
    console.log(`${file} ${((Date.now() - start) / 1000).toFixed(0)}s`);
  };
  for (const [id, pose] of Object.entries(STOPS)) if (!only.length || only.includes(id)) for (const shape of ["phone", "tall", "wide"]) await shoot(`${id}-${shape}`, id, shape === "wide" || !PHONE[id] ? pose : { ...pose, lamp: PHONE[id] }, SHAPES[shape].size, false);
  for (const [slug, [id, pose]] of Object.entries(CARDS)) if (!only.length || only.includes(slug)) await shoot(`${slug}-card`, id, pose, SHAPES.card.size, true);
  // The picture that other sites show next to a link to this one.
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  await card.goto("http://localhost:4998/");
  await card.setContent(`<style>@font-face{font-family:A;src:url(/fonts/anybody.woff2);font-weight:100 900;font-stretch:50% 150%}body{margin:0;background:#000 url(/masters/garden-wide.png) 50% 172px/1200px auto no-repeat;height:630px;font:340 128px/.86 A;color:#eaf5f3}p{margin:0;position:absolute;left:56px;top:38px}span{display:inline-block}</style><p><span style="font-stretch:150%">Nine</span> <span style="font-stretch:100%;font-weight:570">Kilometres</span> <br><span style="font-stretch:50%;font-weight:800;letter-spacing:.02em">Down</span></p>`);
  await card.evaluate(() => document.fonts.ready); await card.waitForTimeout(800);
  writeFileSync(".masters/social.png", await card.screenshot());
  await sharp(".masters/social.png").resize(1200, 630).jpeg({ quality: 86, mozjpeg: true }).toFile("public/social.jpg");
  await browser.close();
  server.close();
}

const files = new Map();
mkdirSync(".masters/done", { recursive: true });
/** AVIF takes long to compress, so a picture that has not changed is not compressed again. */
async function once(key, make) { const f = `.masters/done/${key}`; if (existsSync(f)) return readFileSync(f); const data = await make(); writeFileSync(f, data); return data; }
async function encode(name, { avif, webp }) {
  const master = `.masters/${name}.png`, id = createHash("sha256").update(readFileSync(master)).digest("hex").slice(0, 16);
  for (const w of avif) files.set(`${name}-${w}.avif`, await once(`${id}-${w}-q60.avif`, () => sharp(master).resize({ width: w }).avif({ quality: 60, effort: 3, bitdepth: 10, chromaSubsampling: "4:4:4" }).toBuffer()));
  for (const w of webp) files.set(`${name}-${w}.webp`, await once(`${id}-${w}-q82.webp`, () => sharp(master).resize({ width: w }).webp({ quality: 82, effort: 6, smartSubsample: true }).toBuffer()));
  console.log(`${name} ${[...files].filter(([k]) => k.startsWith(`${name}-`)).map(([k, v]) => `${k.slice(name.length + 1)} ${Math.round(v.length / 1024)}K`).join(", ")}`);
}
for (const id of Object.keys(STOPS)) for (const shape of ["phone", "tall", "wide"]) await encode(`${id}-${shape}`, SHAPES[shape]);
for (const slug of Object.keys(CARDS)) await encode(`${slug}-card`, SHAPES.card);

const hash = createHash("sha256");
for (const k of [...files.keys()].sort()) hash.update(k).update(files.get(k));
const edition = hash.digest("hex").slice(0, 8);
rmSync("public/pictures", { recursive: true, force: true });
mkdirSync(`public/pictures/${edition}`, { recursive: true });
for (const [name, data] of files) writeFileSync(`public/pictures/${edition}/${name}`, data);
writeFileSync("content/pictures.json", `${JSON.stringify({ folder: `/pictures/${edition}`, shapes: SHAPES }, null, 2)}\n`);
console.log(`${files.size} files, ${(([...files.values()].reduce((a, b) => a + b.length, 0)) / 1e6).toFixed(1)} MB, in public/pictures/${edition}`);
