import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
import { login } from "./login.test-utils.mjs";
import { choose } from "./dropdown.test-utils.mjs";

const server = await preview({
  preview: { host: "127.0.0.1", port: 4195, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const colorScheme of ["dark", "light"]) {
    const p = await browser.newPage({
      colorScheme,
      reducedMotion: "reduce",
      viewport: { width: 1280, height: 768 },
    });
    p.setDefaultTimeout(4000);
    const el = (s) => p.locator(s);
    const click = (s) => p.getByText(s, { exact: true }).last().click();
    const menu = () =>
      el("nav button").filter({ hasText: "Задания демо" }).click();
    const bar = el(".guide-bar");
    const panel = el(".guide-panel");
    const check = async () => {
      assert.equal(
        await p.evaluate(() => document.body.scrollWidth > innerWidth),
        false,
      );
      assert.deepEqual(
        await p.evaluate(async () =>
          (
            await axe.run(document.querySelector("dialog[open]") || document)
          ).violations.map((v) => [
            v.id,
            v.nodes[0].target,
            v.nodes[0].failureSummary,
          ]),
        ),
        [],
      );
    };
    await p.goto(server.resolvedUrls.local[0]);
    await login(p);
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    await check();
    await click("Пропустить");
    await p.reload();
    await el("tbody").waitFor();
    assert.equal(await bar.count(), 0);
    await menu();
    await el(".guide-list button").first().click();
    await bar.waitFor();
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    await check();
    await click("Готово");
    await click("Пропустить");
    assert.ok(await bar.getByText("Готово").isDisabled());
    await choose(el("header .user"), 2);
    await click("Готово");
    await el('[aria-label="Свернуть задание"]').click();
    await menu();
    await panel.locator("textarea").fill("Тестовый отзыв");
    await p.reload();
    await panel.waitFor();
    assert.equal(
      await panel.locator("textarea").inputValue(),
      "Тестовый отзыв",
    );
    assert.match(await panel.innerText(), /Выполнено 2 из 7/);
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    await check();
    await el(".guide-list button").nth(1).click();
    for (const role of [1, 1, 3, 2, 3]) {
      await choose(el("header .user"), role);
      await click("Готово");
    }
    await panel.waitFor();
    assert.match(await panel.innerText(), /Все задания выполнены/);
    await p.setViewportSize({ width: 320, height: 560 });
    await check();
    await el(".guide-list button").first().click();
    await check();
    await p.setViewportSize({ width: 1280, height: 768 });
    await click("Сбросить демо");
    await click("Подтвердить");
    await bar.getByText("Начать демо").waitFor();
    await click("Начать демо");
    assert.match(await bar.innerText(), /Начало смены/);
    await p.close();
    console.log(colorScheme, "guide OK");
  }
} finally {
  await browser.close();
  await server.close();
}
