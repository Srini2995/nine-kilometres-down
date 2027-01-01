import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { SCENES } from "../../content/dive";

const ready = (p: Page) => p.waitForSelector("html[data-ready]", { timeout: 60_000 });
const watch = (p: Page) => { const bad: string[] = []; p.on("pageerror", (e) => bad.push(String(e))); p.on("console", (m) => { if (m.type() === "error") bad.push(m.text()); }); return bad; };

test("the dive starts, sinks and measures the depth", async ({ page }) => {
  const bad = watch(page);
  await page.goto("/"); await ready(page);
  const depth = page.locator(".gauge .metres span");
  await expect(depth).toHaveText("0");
  await page.getByRole("link", { name: "Start sinking" }).click();
  await expect(depth).toHaveText("12", { timeout: 20_000 });
  await page.evaluate(() => document.getElementById("garden")!.scrollIntoView());
  await expect(depth).toHaveText("9,533", { timeout: 20_000 });
  expect(bad).toEqual([]);
});

test("every scene's shaders work, and nothing in the bright water is black", async ({ page }) => {
  test.setTimeout(240_000);
  // The live site does not report a shader that fails to build, it just leaves a hole. So look at every one of them here.
  await page.addInitScript(() => {
    const made: [WebGL2RenderingContext, WebGLProgram][] = [], link = WebGL2RenderingContext.prototype.linkProgram;
    WebGL2RenderingContext.prototype.linkProgram = function (p) { link.call(this, p); made.push([this, p]); };
    Object.assign(window, { shaders: () => ({ all: made.length, broken: made.filter(([g, p]) => g.isProgram(p) && !g.getProgramParameter(p, g.LINK_STATUS)).map(([g, p]) => g.getAttachedShaders(p)!.map((x) => g.getShaderInfoLog(x)).join(" ").slice(0, 300)) }) });
  });
  await page.goto("/"); await ready(page);
  for (const s of SCENES) { await page.evaluate((id) => document.getElementById(id)!.scrollIntoView(), s.id); await expect(page.locator(".ruler li[data-here]")).toHaveCount(1); await page.waitForTimeout(700); }
  const { all, broken } = await page.evaluate(() => (window as unknown as { shaders: () => { all: number; broken: string[] } }).shaders());
  expect(broken).toEqual([]); expect(all).toBeGreaterThan(40);
  await page.addStyleTag({ content: "main, .top, .gauge, .ruler { visibility: hidden !important; }" });
  for (const [id, off] of [["surface", 0], ["surface", 0.5], ["kelp", 0], ["kelp", 0.6], ["crystal", 0], ["crystal", 0.6], ["sardines", 0]] as const) {
    await page.evaluate(([i, o]) => { document.getElementById(i)!.scrollIntoView(); scrollBy(0, innerHeight * o); }, [id, off] as const); await page.waitForTimeout(1500);
    const { data } = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true }); let black = 0;
    for (let i = 0; i < data.length; i += 3) if (data[i]! + data[i + 1]! + data[i + 2]! < 30) black++;
    expect(black / (data.length / 3), `${id} ${off}`).toBeLessThan(0.002);
  }
});

test("touching an animal tells you about it and adds it to the guide", async ({ page }) => {
  await page.goto("/#crystal"); await ready(page);
  const stop = page.locator('[data-stop="crystal"]');
  await expect(stop.locator(".answer")).toBeHidden();
  await expect(page.locator(".gauge .metres span")).toHaveText("30", { timeout: 20_000 });
  await stop.getByRole("button", { name: "Touch the jelly" }).click();
  await expect(stop.locator(".answer")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("link", { name: /Field guide/ }).first()).toContainText("1/14");
  await page.goto("/guide");
  await expect(page.getByText("You have met")).toHaveCount(1);
});

test("every stop can be done with its button alone", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/"); await ready(page);
  for (const s of SCENES) {
    await page.evaluate((id) => document.getElementById(id)!.scrollIntoView(), s.id);
    const stop = page.locator(`[data-stop="${s.id}"]`);
    await stop.getByRole("button", { name: s.button }).click({ timeout: 20_000 });
    await expect(stop, s.id).toHaveAttribute("data-met", "yes", { timeout: 25_000 });
  }
  await expect(page.getByText("You met everyone.")).toBeAttached();
});

test("you can draw on the cup, undo it, and it is still there next time", async ({ page }) => {
  await page.goto("/"); await ready(page);
  await page.getByRole("button", { name: "Draw on your cup" }).click();
  const box = page.getByRole("dialog", { name: "Draw on your cup" }), board = box.locator("canvas");
  await expect(box).toBeVisible();
  const look = () => board.evaluate((c: HTMLCanvasElement) => c.toDataURL().length), first = await look();
  await box.getByLabel("red").check({ force: true });
  const r = (await board.boundingBox())!;
  await page.mouse.move(r.x + 40, r.y + 40); await page.mouse.down(); await page.mouse.move(r.x + 200, r.y + 90, { steps: 8 }); await page.mouse.up();
  const drawn = await look(); expect(drawn).not.toBe(first);
  await box.getByRole("button", { name: "Undo" }).click(); expect(await look()).toBe(first);
  await box.getByLabel("Write something").fill("Hi"); await box.getByRole("button", { name: "Write it" }).click();
  const written = await look(); expect(written).not.toBe(first);
  await box.getByRole("button", { name: "Done" }).click(); await expect(box).toBeHidden();
  await page.reload(); await ready(page); await page.getByRole("button", { name: "Draw on your cup" }).click();
  await expect.poll(look).toBe(written);
});

test("the picture can be saved", async ({ page }) => {
  await page.goto("/"); await ready(page);
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save the picture" }).click()]);
  expect(file.suggestedFilename()).toBe("my-cup-9533-m.png");
});

test("people who want less motion get pictures and all of the text", async ({ browser }) => {
  const c = await browser.newContext({ reducedMotion: "reduce" }), page = await c.newPage();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "still");
  for (const s of SCENES) await expect(page.getByText(s.answer)).toBeVisible();
  const img = page.locator('[data-stop="garden"] .still img'); await img.scrollIntoViewIfNeeded();
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(1000);
  await page.getByRole("button", { name: "Motion" }).click(); await ready(page);
  await c.close();
});

test("everything can be read without JavaScript", async ({ browser }) => {
  const c = await browser.newContext({ javaScriptEnabled: false }), page = await c.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nine Kilometres Down");
  await expect(page.getByText(SCENES[13]!.answer)).toBeVisible();
  await c.close();
});

test("no accessibility problems on any kind of page", async ({ browser }) => {
  for (const [path, motion] of [["/", "reduce"], ["/", "no-preference"], ["/guide", "reduce"], ["/guide/barreleye", "reduce"], ["/guide/crystal-jelly", "reduce"], ["/made", "reduce"], ["/nowhere", "reduce"]] as const) {
    const c = await browser.newContext({ reducedMotion: motion }), page = await c.newPage();
    await page.goto(path); if (motion === "no-preference") await ready(page);
    // While diving, the words stand on a moving picture that this tool can't see. The next test measures those from the screen itself.
    const axe = new AxeBuilder({ page }); if (motion === "no-preference") axe.disableRules(["color-contrast"]);
    const { violations } = await axe.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
    expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
    await c.close();
  }
});

const light = (c: number) => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const shine = (r: number, g: number, b: number) => 0.2126 * light(r) + 0.7152 * light(g) + 0.0722 * light(b);
for (const [name, size] of [["a laptop", { width: 1440, height: 810 }], ["a phone", { width: 390, height: 761 }]] as const) {
  test(`words can be read on what is really behind them, on ${name}`, async ({ browser }) => {
    test.setTimeout(480_000);
    const c = await browser.newContext({ viewport: size }), page = await c.newPage(), faint: string[] = [];
    await page.goto("/"); await ready(page);
    for (const id of ["surface", ...SCENES.map((s) => s.id)]) {
      await page.evaluate((i) => { document.getElementById(i)!.scrollIntoView(); const s = document.querySelector<HTMLElement>(`[data-stop="${i}"]`)!; if (i !== "surface") s.dataset.met = "yes"; }, id);
      if (id === "garden") await page.evaluate(() => (document.querySelector('[data-touch="garden"]') as HTMLElement).click());
      await page.waitForTimeout(3500);
      const words = await page.evaluate((i) => [...document.querySelectorAll<HTMLElement>(`[data-stop="${i}"] .words :is(h1 > span, h2, .words > p:not(.depth), .answer p, .ask p), .gauge p, .top .mark, .top nav a`)].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((e) => {
        const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(), s = getComputedStyle(e);
        return { text: e.textContent!.slice(0, 24), box: [b.left, b.top, b.width, b.height].map(Math.round), ink: s.color.match(/[\d.]+/g)!.map(Number), need: parseFloat(s.fontSize) >= 24 ? 3 : 4.5 };
      }), id);
      const hide = await page.addStyleTag({ content: ".words *, .top *, .gauge * { color: transparent !important; } .words button, .words a { visibility: hidden !important; }" });
      const { data, info } = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      await hide.evaluate((e) => (e as HTMLElement).remove());
      for (const w of words) {
        const [x, y, a, b] = w.box as [number, number, number, number], ink = shine(w.ink[0]!, w.ink[1]!, w.ink[2]!), all: number[] = [];
        for (let j = Math.max(0, y); j < Math.min(info.height, y + b); j += 2) for (let i = Math.max(0, x); i < Math.min(info.width, x + a); i += 2) { const k = (j * info.width + i) * 3, l = shine(data[k]!, data[k + 1]!, data[k + 2]!); all.push((Math.max(l, ink) + 0.05) / (Math.min(l, ink) + 0.05)); }
        const low = all.sort((m, n) => m - n)[Math.floor(all.length * 0.05)]; // the worst twentieth of the background
        if (low !== undefined && low < w.need) faint.push(`${id}: "${w.text}" ${low.toFixed(2)} instead of ${w.need}`);
      }
    }
    expect(faint).toEqual([]); await c.close();
  });
}

test("links go somewhere, and every page describes itself", async ({ page, request }) => {
  const seen = new Set<string>(), todo = ["/"];
  while (todo.length) {
    const path = todo.pop()!; if (seen.has(path)) continue; seen.add(path);
    const r = await request.get(path); expect(r.status(), path).toBe(200);
    if (!(r.headers()["content-type"] ?? "").includes("html")) continue;
    const html = await r.text();
    expect(html, path).toMatch(/<title>[^<]{10,}<\/title>/); expect(html, path).toMatch(/<meta name="description" content="[^"]{40,}"/); expect(html, path).toContain('rel="canonical"');
    expect(html.match(/<h1/g), path).toHaveLength(1);
    for (const m of html.matchAll(/<a [^>]*href="(\/[^"#]*)(?:#([^"]*))?"/g)) todo.push(m[1]!);
  }
  expect(seen.size).toBe(17);
  for (const p of ["/sitemap.xml", "/robots.txt", "/llms.txt", "/manifest.webmanifest", "/social.jpg"]) expect((await request.get(p)).status(), p).toBe(200);
  expect((await page.goto("/nowhere"))!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nothing at this depth");
});

test("the first picture fills the screen and has the right colours before the sea has started", async ({ browser }) => {
  for (const size of [{ width: 903, height: 1002 }, { width: 390, height: 844 }, { width: 1280, height: 1024 }]) {
    const c = await browser.newContext({ viewport: size }), page = await c.newPage();
await page.route("**/*.js", (r) => r.abort()); // only what arrives with the page itself
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-mode", "live");
    await expect(page.locator("html")).toHaveAttribute("data-tone", "shallow");
    const b = (await page.locator(".hero .still img").boundingBox())!;
    expect(Math.round(b.width)).toBe(size.width); expect(b.height).toBeGreaterThanOrEqual(size.height - 1);
    await c.close();
  }
});

test("colours stay right when you go from page to page", async ({ page }) => {
  await page.goto("/"); await ready(page);
  await page.getByRole("link", { name: "What’s real" }).first().click(); await expect(page).toHaveURL("/made");
  await expect(page.locator(".top .mark")).toHaveCSS("color", "rgb(234, 245, 243)");
  await page.getByRole("link", { name: "Nine Kilometres Down, start" }).click(); await ready(page);
  await expect(page.locator(".top .mark")).toHaveCSS("color", "rgb(4, 40, 59)");
});

test("an animal in the guide can be turned with the keyboard", async ({ page }) => {
  await page.goto("/guide/dumbo-octopus");
  const model = page.locator(".specimen[data-ready]"); await model.waitFor({ timeout: 60_000 });
  await model.focus(); const before = await model.locator("canvas").screenshot();
  await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(1500);
  expect((await model.locator("canvas").screenshot()).equals(before)).toBe(false);
});
