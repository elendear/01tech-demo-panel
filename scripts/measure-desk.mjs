import { chromium } from "playwright-core";
import { preview } from "vite";
import { login } from "../login.test-utils.mjs";

// Run against a production build. Pass a saved dist directory for comparison.
const server = await preview({
  build: { outDir: process.argv[2] || "dist" },
  preview: { host: "127.0.0.1", port: 4199, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (let pass = 0; pass < 3; pass++) {
    const page = await browser.newPage({
      locale: "ru-RU",
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(7000);
    await page.addInitScript(() => {
      const write = Storage.prototype.setItem;
      window.writes = [];
      Storage.prototype.setItem = function (key, value) {
        if (this === localStorage)
          window.writes.push({ key, size: value.length });
        return write.call(this, key, value);
      };
    });
    const jsBytes = () =>
      page.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .filter((entry) => entry.name.endsWith(".js"))
          .reduce((n, entry) => n + entry.decodedBodySize, 0),
      );
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Performance.enable");
    const scriptTime = async () =>
      (await cdp.send("Performance.getMetrics")).metrics.find(
        (m) => m.name === "ScriptDuration",
      ).value;
    await page.goto("http://127.0.0.1:4199/");
    await page.locator("#login-email").waitFor();
    const entryJS = await jsBytes();
    await login(page);
    await page.getByText("#4821", { exact: true }).waitFor();
    const queueJS = await jsBytes();
    const start = await scriptTime();
    await page.waitForTimeout(3200);
    const idleScriptMs = Math.round(((await scriptTime()) - start) * 1000);
    await page.getByText("#4821", { exact: true }).click();
    const input = page.locator("article textarea");
    await input.focus();
    await page.evaluate(() => {
      window.writes.length = 0;
    });
    await input.pressSequentially("Checking your transaction now.");
    const { writes, chars, fullSnapshots } = await page.evaluate(() => ({
      writes: window.writes.length,
      chars: window.writes.reduce((n, w) => n + w.size, 0),
      fullSnapshots: window.writes.filter((w) => w.key.endsWith(".desk"))
        .length,
    }));
    await page.reload();
    if ((await input.inputValue()) !== "Checking your transaction now.")
      throw Error("Draft lost");
    console.log({
      entryJS,
      queueJS,
      idleScriptMs,
      writes,
      chars,
      fullSnapshots,
    });
    await page.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
