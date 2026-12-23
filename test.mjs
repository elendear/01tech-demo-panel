import { login } from "./login.test-utils.mjs";
import { choose } from "./dropdown.test-utils.mjs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const server = await (
  await import("vite")
).preview({ preview: { host: "127.0.0.1", port: 4173 } });
try {
  const p = await browser.newPage({
    locale: "ru-RU",
    viewport: { width: 1280, height: 850 },
  });
  p.setDefaultTimeout(6000);
  p.on("pageerror", console.error);
  await p.goto(server.resolvedUrls.local[0]);
  await login(p);
  const sel = (x) => p.locator(x),
    click = async (x) => p.getByText(x, { exact: true }).last().click(),
    role = (x) => choose(sel("header .user"), x),
    esc = () => p.keyboard.press("Escape"),
    wait = () => p.waitForTimeout(500);
  await sel("tbody").waitFor();
  for (const width of [1280, 1401, 1440, 1551, 1920]) {
    await p.setViewportSize({ width, height: 850 });
    console.log(
      width,
      await sel(".scroll").evaluate((x) => x.scrollWidth - x.clientWidth),
    );
    if (width === 1280) await p.screenshot({ path: "queue.png" });
  }
  await p.setViewportSize({ width: 1280, height: 850 });
  await click("#4821");
  await sel("textarea").fill("черновик");
  await click("Открыть полную карточку");
  await click("Ордера");
  await click("O-884261");
  await esc();
  await esc();
  assert.equal(await sel("textarea").inputValue(), "черновик");
  await sel("aside button").filter({ hasText: "O-884261" }).click();
  await click("Создать корректировку");
  await click("Отправить на согласование");
  await p
    .locator("dialog[open] .confirm-actions button.primary")
    .last()
    .click();
  await wait();
  await sel("aside button").filter({ hasText: "O-884261" }).click();
  await click("Корректировка №302 · Ожидает");
  assert.ok(await p.getByText("Одобрить", { exact: true }).isDisabled());
  await esc();
  await esc();
  await role(2);
  await click("Согласования");
  await click("Требует Head");
  assert.ok(await p.getByText("Одобрить", { exact: true }).isDisabled());
  await esc();
  await click("302");
  await click("Одобрить");
  await p
    .locator("dialog[open] .confirm-actions button.primary")
    .last()
    .click();
  await wait();
  await click("Очередь тикетов");
  await click("#4821");
  assert.match(await sel("aside").innerText(), /982,10/);
  await choose(sel('[aria-label="Шаблоны"]'), 2);
  await click("Отправить");
  await wait();
  await choose(sel("article .drop-trigger").first(), "Решён");
  await wait();
  await click("Очередь");
  await click("#4819");
  assert.ok(await p.getByText("Корректировка", { exact: true }).isDisabled());
  await role(3);
  await click("Согласования");
  await click("301");
  await sel("textarea").fill("Комиссия соответствует тарифу");
  await click("Отклонить");
  await p
    .locator("dialog[open] .confirm-actions button.primary")
    .last()
    .click();
  await wait();
  await role(1);
  await sel('button[aria-label^="Уведомления"]').click();
  await sel("dialog button").filter({ hasText: "Отклонена" }).click();
  assert.match(await sel(".feed").innerText(), /Комиссия соответствует/);
  await sel('[aria-label="Тема"]').click();
  await click("Корректировка");
  await esc();
  await role(0);
  await click("Корректировка");
  await sel(".form input[inputmode]").first().fill("25");
  await choose(sel(".form .drop-trigger").last(), "Возврат комиссии");
  await sel(".form textarea").fill("Возврат по обращению клиента");
  assert.ok(
    await p.getByText("Отправить на согласование", { exact: true }).isEnabled(),
  );
  await esc();
  await click("Сбросить изменения");
  await role(1);
  await sel('button[aria-label="Параметры демо"]').click();
  await sel(".demo-tools [role=switch]").click();
  await sel('button[aria-label="Параметры демо"]').click();
  await click("Корректировка");
  await sel(".form input[inputmode]").first().fill("25");
  await choose(sel(".form .drop-trigger").last(), "Возврат комиссии");
  await sel(".form textarea").fill("Возврат по обращению клиента");
  await click("Применить");
  await p
    .locator("dialog[open] .confirm-actions button.primary")
    .last()
    .click();
  await click("Повторить");
  await wait();
  assert.match(await sel("aside").innerText(), /294,00/);
  await click("Сбросить демо");
  await p
    .locator("dialog[open] .confirm-actions button.primary")
    .last()
    .click();
  await sel("tbody").waitFor();
  await p.keyboard.press("j");
  await p.keyboard.press("Enter");
  await sel("aside").waitFor();
  assert.match(await sel("aside").innerText(), /342,10/);
  console.log("OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
