import { login } from "./login.test-utils.mjs";
import { choose } from "./dropdown.test-utils.mjs";
import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4197 },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    locale: "ru-RU",
    viewport: { width: 1703, height: 1261 },
  });
  p.setDefaultTimeout(4000);
  await p.goto(server.resolvedUrls.local[0]);
  await login(p);
  const el = (s) => p.locator(s),
    click = async (s) => el(s).first().click(),
    boxes = el("tbody [role=checkbox]"),
    mark = (index, range = false) =>
      boxes.nth(index).click({ modifiers: range ? ["Shift"] : [] });
  const check = async (expected) =>
    assert.deepEqual(
      await boxes.evaluateAll((xs) =>
        xs.flatMap((x, i) =>
          x.getAttribute("aria-checked") === "true" ? [i] : [],
        ),
      ),
      expected,
    );
  await mark(1);
  await mark(5, true);
  await check([1, 2, 3, 4, 5]);
  await mark(3, true);
  await check([4, 5]);
  await mark(4);
  await check([5]);
  await mark(1, true);
  await check([1, 2, 3, 4, 5]);
  await click("thead [role=checkbox]");
  await click("thead [role=checkbox]");
  await check([]);
  await p.getByRole("button", { name: "Номер", exact: true }).click();
  await mark(6);
  await mark(3, true);
  await check([3, 4, 5, 6]);
  const filters = p.getByRole("button", { name: "Фильтры", exact: true });
  assert.equal(await filters.getAttribute("aria-expanded"), "false");
  assert.equal(
    await filters.evaluate((button) => button.classList.contains("primary")),
    false,
  );
  await filters.click();
  assert.equal(await filters.getAttribute("aria-expanded"), "true");
  await choose(el('button[aria-label="SLA"]'), "Просрочено");
  await check([]);
  assert.equal(await boxes.count(), 2);
  await mark(0);
  await boxes.nth(1).press("Shift+Space");
  await check([0, 1]);
  await choose(el('button[aria-label="SLA"]'), "Без SLA");
  assert.equal(await boxes.count(), 3);
  await click("nav [data-section='2']");
  assert.equal(await el("tbody tr").count(), 20);
  assert.equal(await el("tbody .avatar").count(), 0);
  await el("tbody tr").last().click();
  await el("dialog").waitFor();
  await p.keyboard.press("Escape");
  await el("dialog").waitFor({ state: "detached" });
  assert.equal(await el(".logo").innerText(), "Invest Support");
  assert.equal(await el(".logo img").count(), 0);
  await click("nav [data-section='5']");
  assert.equal(await el("tbody tr").count(), 20);
  await el("tbody tr").first().click();
  assert.match(await el("dialog").innerText(), /SAP/);
  assert.equal(await el("dialog tbody tr").count(), 3);
  await el("dialog").getByRole("tab", { name: "Счёт", exact: true }).click();
  await el("dialog tbody tr").filter({ hasText: "O-884259" }).click();
  await el("dialog")
    .last()
    .getByRole("button", { name: /O-884259/ })
    .click();
  assert.match(await el("dialog").last().innerText(), /ASML/);
  console.log("Selection, SLA, clients, portfolios and execution links OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
