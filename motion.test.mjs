import { login } from "./login.test-utils.mjs";
import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const server = await preview({
  preview: { host: "127.0.0.1", port: 4191, strictPort: true },
});
try {
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const p = await browser.newPage({
      locale: "ru-RU",
      reducedMotion,
      viewport: { width: 1280, height: 820 },
    });
    p.setDefaultTimeout(4000);
    const cdp = await p.context().newCDPSession(p);
    await cdp.send("Animation.enable");
    const slow = async (rate) =>
      cdp.send("Animation.setPlaybackRate", { playbackRate: rate });
    const motion = async (s) =>
      p
        .locator(s)
        .last()
        .evaluate((el) =>
          el
            .getAnimations()
            .map((a) => a.transitionProperty || a.animationName),
        );
    await p.goto("http://127.0.0.1:4191");
    await login(p);
    await p.locator("tbody").waitFor();
    const check = async (s, prop) => {
      const active = await motion(s);
      console.log(reducedMotion, s, active);
      if (reducedMotion === "reduce")
        assert.ok(active.every((x) => x === "opacity"));
      else assert.ok(active.includes(prop));
    };
    await slow(0.1);
    const click = async (s) => p.locator(s).first().click();
    await click(".tabs button:nth-of-type(2)");
    await check(".tab-line", "transform");
    await click(".tabs button:first-of-type");
    const filters = p.getByRole("button", { name: "Фильтры", exact: true });
    await filters.click();
    await check(".filter-toggle svg", "rotate");
    await check(
      ".expand:first-of-type + .expand, .tools + .expand",
      "transform",
    );
    await filters.click();
    await click(".theme");
    await check(".theme svg", "scale");
    await click(".theme");

    await slow(1);
    await p.waitForTimeout(500);
    await click("tbody tr");
    await p.waitForTimeout(350);
    await slow(0.1);
    await click("aside .link");
    await p.waitForTimeout(120);
    await check("dialog", "transform");
    await p.keyboard.press("Escape");
    await slow(1);
    await p.locator("dialog").waitFor({ state: "detached" });
    await slow(0.1);
    await click('button[aria-label^="Уведомления"]');
    await p.waitForTimeout(140);
    await check("dialog", "transform");
    await p.keyboard.press("Escape");
    await slow(1);
    await p.locator("dialog").waitFor({ state: "detached" });
    await p.keyboard.press("Control+k");
    await p.locator("dialog input").fill("4821");
    assert.equal(await p.locator("dialog").count(), 1);
    await p.keyboard.press("Escape");
    await p.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
