import { chromium } from "playwright-core";
import { preview } from "vite";
import { login } from "./login.test-utils.mjs";
import { choose } from "./dropdown.test-utils.mjs";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4191, strictPort: true },
});
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({
    locale: "ru-RU",
    reducedMotion: "reduce",
    colorScheme: "light",
  });
  p.setDefaultTimeout(4500);
  const el = (s) => p.locator(s),
    click = (s) => p.getByText(s, { exact: true }).last().click();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const submit = async (s) => {
    await click(s);
    await p
      .locator("dialog[open] .confirm-actions button.primary")
      .last()
      .click();
    await el("dialog").first().waitFor({ state: "detached" });
  };
  await p.goto("http://127.0.0.1:4191");
  await login(p);
  await p.evaluate(() => localStorage.setItem("other", "keep"));
  await el(".theme").click();
  await el("tbody [role=checkbox]").first().click();
  await p.reload();
  await el(".app.dark tbody").waitFor();
  assert.equal(
    await el("tbody [role=checkbox]").first().getAttribute("aria-checked"),
    "true",
  );
  await click("#4821");
  // Simulate both formats used before drafts moved out of the main snapshot.
  await p.evaluate(() => {
    const key = "invest-desk.v1.desk";
    const saved = JSON.parse(localStorage.getItem(key));
    saved.draft = { 9642: "старый ответ", "1:9643": "старая заметка" };
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await p.reload();
  assert.equal(await el("article textarea").inputValue(), "старый ответ");
  await click("Внутренняя заметка");
  assert.equal(await el("article textarea").inputValue(), "старая заметка");
  await click("Ответ клиенту");
  const snapshot = () =>
    p.evaluate(() => localStorage.getItem("invest-desk.v1.desk"));
  const current = await snapshot();
  assert.equal("draft" in JSON.parse(current), false);
  await el("article textarea").fill("черновик");
  assert.equal(await snapshot(), current);
  const timer = async () =>
    (await el("article code.danger").innerText())
      .match(/\d+/g)
      .reduce((a, v) => a * 60 + Number(v), 0);
  const before = await timer();
  await el("aside button").filter({ hasText: "O-884261" }).click();
  await click("Создать корректировку");
  await el(".form textarea").fill("Контрольный комментарий для проверки");
  await p.goto("about:blank");
  await p.waitForTimeout(2250);
  await p.goto("http://127.0.0.1:4191");
  assert.equal(
    await el(".form textarea").inputValue(),
    "Контрольный комментарий для проверки",
  );
  assert.ok((await timer()) >= before + 2);
  assert.equal(await el("article textarea").inputValue(), "черновик");
  await submit("Отправить на согласование");
  await choose(el("header .user"), 2);
  await click("Согласования");
  await click("302");
  await p.reload();
  await submit("Одобрить");
  await p.reload();
  await click("Очередь тикетов");
  await click("#4821");
  assert.match(await el("aside").innerText(), /982,10/);
  assert.match(await el(".feed").innerText(), /Заявка одобрена/);
  await click("Сбросить демо");
  await p
    .locator("dialog[open] .confirm-actions button.primary")
    .last()
    .click();
  await el(".app:not(.dark) tbody").waitFor();
  await click("#4821");
  assert.match(await el("aside").innerText(), /342,10/);
  assert.equal(await el("article textarea").inputValue(), "");
  assert.equal(
    await p.evaluate(() => localStorage.getItem("invest-desk.v1.drafts")),
    null,
  );
  assert.equal(await p.evaluate(() => localStorage.getItem("other")), "keep");
  assert.deepEqual(errors, []);
  console.log("Persistence and reset OK");
} finally {
  await b.close();
  server.httpServer.close();
}
