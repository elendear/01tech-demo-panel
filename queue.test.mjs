import { login } from "./login.test-utils.mjs";
import { choose } from "./dropdown.test-utils.mjs";
import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4197, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1703, height: 1261 } });
  p.setDefaultTimeout(4000);
  await p.goto("http://127.0.0.1:4197");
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
  await click("nav button:nth-of-type(2)");
  assert.equal(await el("tbody tr").count(), 20);
  assert.equal(await el("tbody .avatar").count(), 0);
  await el("tbody tr").last().click();
  await el("dialog").waitFor();
  await p.keyboard.press("Escape");
  await el("dialog").waitFor({ state: "detached" });
  const brands = el("header .drop-trigger").first(),
    logos = new Set(),
    colors = new Set();
  for (const x of ["", "NordBet", "LuckyFjord"]) {
    await choose(brands, x || "Все бренды");
    const logo = el(".logo");
    assert.equal(await logo.innerText(), x);
    assert.equal(
      await logo.getByRole("img", { name: "01.tech" }).count(),
      x ? 0 : 1,
    );
    logos.add(await logo.locator("svg").innerHTML());
    colors.add(
      await el(".app").evaluate((x) =>
        getComputedStyle(x).getPropertyValue("--brand"),
      ),
    );
    assert.equal(await el("tbody tr").count(), x ? 10 : 20);
  }
  assert.equal(logos.size, 3);
  assert.equal(colors.size, 3);
  console.log("Selection, SLA, branding and profiles OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
