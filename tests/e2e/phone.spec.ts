import { expect, test } from "@playwright/test";
import { SCENES } from "../../content/dive";

for (const [w, h] of [[390, 761], [390, 664], [360, 640], [320, 568]] as const) {
  test.describe(`${w} by ${h}`, () => {
    test.use({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    test("words fit, and nothing runs off the side", async ({ page }) => {
      test.setTimeout(150_000);
      await page.goto("/"); await page.waitForSelector("html[data-ready]", { timeout: 60_000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(w);
      for (const { id } of SCENES) {
        const box = await page.evaluate((i) => {
          document.getElementById(i)!.scrollIntoView(); const s = document.querySelector<HTMLElement>(`[data-stop="${i}"]`)!; s.dataset.met = "yes";
          const r = (q: string) => s.querySelector(q)!.getBoundingClientRect();
          return { top: r("h2").top, bottom: Math.max(r(".ask").bottom, r(".answer").bottom), right: Math.max(...[...s.querySelectorAll("h2, .text, .ask, .answer")].map((e) => e.getBoundingClientRect().right)), gauge: document.querySelector(".gauge")!.getBoundingClientRect().top };
        }, id);
        expect(box.top, `${id} headline is under the top line`).toBeGreaterThan(54);
        expect(box.bottom, `${id} text runs into the gauge`).toBeLessThanOrEqual(box.gauge + 4);
        expect(box.right, id).toBeLessThanOrEqual(w);
      }
    });
  });
}

test.describe("a sharp screen", () => {
  test.use({ viewport: { width: 390, height: 761 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  test("the sea is drawn with enough pixels", async ({ page }) => {
    await page.goto("/"); await page.waitForSelector("html[data-ready]", { timeout: 60_000 });
    // Software drawing in tests is slow, so the quality steps down here. Even the lowest step has to stay sharper than 1.4 pixels per point.
    expect(await page.locator(".sea canvas").evaluate((c: HTMLCanvasElement) => c.width / c.clientWidth)).toBeGreaterThan(1.4);
  });
  test("still pictures are made for a tall screen and big enough for it", async ({ browser }) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 761 }, deviceScaleFactor: 3, reducedMotion: "reduce" }), page = await c.newPage();
    await page.goto("/");
    const img = page.locator('[data-stop="kelp"] .still img'); await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.currentSrc)).toMatch(/kelp-phone-1320\.avif$/);
    await c.close();
  });
});
