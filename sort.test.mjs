import { login } from "./login.test-utils.mjs";
import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4195 },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    locale: "ru-RU",
    viewport: { width: 1703, height: 1261 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(4000);
  await p.goto(server.resolvedUrls.local[0]);
  await login(p);
  const el = (s) => p.locator(s),
    click = async (s) => el(s).first().click(),
    sort = (x) =>
      p.getByRole("button", { name: x, exact: true }).first().click();
  await el("tbody").waitFor();
  for (const width of [1280, 1401, 1440, 1551, 1703]) {
    await p.setViewportSize({ width, height: 1000 });
    console.log(
      width,
      await el(".scroll").evaluate((x) => x.scrollWidth - x.clientWidth),
    );
    assert.equal(
      await el("tbody tr")
        .first()
        .evaluate((x) => x.offsetHeight),
      48,
    );
  }
  assert.equal(
    await el(".primary")
      .first()
      .evaluate((x) => getComputedStyle(x).color),
    "rgb(255, 255, 255)",
  );
  await sort("Номер");
  assert.match(await el("tbody tr").first().innerText(), /4807/);
  await p.keyboard.press("j");
  await p.keyboard.press("Enter");
  await el("article").waitFor();
  await click('[aria-label="Следующий"]');
  assert.match(await el("article").innerText(), /4808/);
  await click("nav [data-section='3']");
  await sort("Сторона");
  assert.match(await el("tbody tr").first().innerText(), /Покупка/);
  await sort("Разница");
  await sort("Разница");
  assert.match(await el("tbody tr").first().innerText(), /640,00/);
  await click("tbody tr");
  assert.match(await el("dialog").innerText(), /O-884261/);
  await sort("Сумма");
  assert.match(await el("dialog tbody tr").first().innerText(), /0,00/);
  console.log("OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
