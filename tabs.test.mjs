import assert from "node:assert/strict";
import { preview } from "vite";
import { chromium } from "playwright-core";
import { login } from "./login.test-utils.mjs";
import { choose } from "./dropdown.test-utils.mjs";

const server = await preview({ preview: { host: "127.0.0.1", port: 4194 } });
const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({
  locale: "ru-RU",
  reducedMotion: "reduce",
});
ctx.setDefaultTimeout(6000);
const errors = [];
const click = (p, name) => p.getByText(name, { exact: true }).last().click();
const compose = (p) => p.locator("article textarea");
const closed = (p) =>
  p.locator("dialog").first().waitFor({ state: "detached" });
const stored = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("invest-desk.v1.desk")));
const message = (p, text) =>
  p.locator(".feed .reply").filter({ hasText: text }).waitFor();
async function open() {
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    window.counts = { writes: 0, add: 0, remove: 0 };
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "invest-desk.v1.desk") window.counts.writes++;
      return save.call(this, key, value);
    };
    for (const name of ["add", "remove"]) {
      const method = name + "EventListener",
        original = window[method];
      window[method] = function (type, ...args) {
        if (type === "keydown") window.counts[name]++;
        return original.call(this, type, ...args);
      };
    }
  });
  await p.goto(server.resolvedUrls.local[0]);
  await login(p);
  return p;
}
async function typeLocally(p, input, text) {
  await input.focus();
  const before = await p.evaluate(() => ({ ...window.counts }));
  await input.pressSequentially(text);
  assert.deepEqual(await p.evaluate(() => window.counts), before);
}
try {
  const a = await open();
  await click(a, "Пропустить");
  const b = await open();
  await a.keyboard.press("Control+k");
  await typeLocally(a, a.locator("dialog input"), "O-884261");
  await a.locator(".result").first().waitFor();
  await a.keyboard.press("Escape");
  await closed(a);
  await a.keyboard.press("Control+k");
  assert.equal(await a.locator("dialog input").inputValue(), "");
  await a.keyboard.press("Escape");
  await closed(a);
  await click(a, "#4821");
  await compose(a).fill("Sent before navigation");
  await compose(a).press("Enter");
  await message(a, "Sent before navigation");
  await click(b, "Клиенты");
  await click(b, "Очередь тикетов");
  await click(b, "#4821");
  await message(b, "Sent before navigation");
  await compose(a).fill("Draft A");
  await compose(b).fill("Draft B");
  await Promise.all([a.reload(), b.reload()]);
  assert.equal(await compose(a).inputValue(), "Draft A");
  assert.equal(await compose(b).inputValue(), "Draft B");
  await Promise.all([compose(a).press("Enter"), compose(b).press("Enter")]);
  for (const p of [a, b]) {
    await message(p, "Draft A");
    await message(p, "Draft B");
  }
  await a.reload();
  await message(a, "Sent before navigation");
  const data = await stored(a);
  const feed = data.db.tickets.find((t) => t.id === 4821).feed;
  for (const text of ["Draft A", "Draft B"])
    assert.equal(feed.filter((row) => row.text === text).length, 1);
  await a.locator("aside button").filter({ hasText: "O-884261" }).click();
  await click(a, "Создать корректировку");
  const form = a.locator(".form textarea");
  await form.fill("");
  await typeLocally(a, form, "Adjustment for SAP order O-884261");
  await choose(b.locator("header .user"), 2);
  await click(b, "Согласования");
  await a.reload();
  assert.equal(await form.inputValue(), "Adjustment for SAP order O-884261");
  await click(a, "Отправить на согласование");
  await a
    .locator("dialog[open] .confirm-actions button.primary")
    .last()
    .click();
  await closed(a);
  await click(b, "302");
  await typeLocally(b, b.locator(".decision textarea"), "Checked the trade");
  await click(b, "Одобрить");
  await b
    .locator("dialog[open] .confirm-actions button.primary")
    .last()
    .click();
  await closed(b);
  await a
    .locator("aside")
    .getByText(/982,10/)
    .first()
    .waitFor();
  assert.equal(
    await a.evaluate(() => sessionStorage.getItem("invest-desk.v1.adjustment")),
    null,
  );
  await a.reload();
  await a
    .locator("aside")
    .getByText(/982,10/)
    .first()
    .waitFor();
  await click(b, "Сбросить демо");
  await b
    .locator("dialog[open] .confirm-actions button.primary")
    .last()
    .click();
  await Promise.all([
    a.locator("tbody").waitFor(),
    b.getByText("#4821", { exact: true }).waitFor(),
  ]);
  await click(a, "#4821");
  assert.match(await a.locator("aside").innerText(), /342,10/);
  assert.equal(await compose(a).inputValue(), "");
  assert.deepEqual(errors, []);
  console.log(
    "Tab sync, concurrent replies, local input, approval and reset OK",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
