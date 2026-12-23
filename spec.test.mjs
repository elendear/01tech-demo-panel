import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
import { login } from "./login.test-utils.mjs";
import { choose } from "./dropdown.test-utils.mjs";

const server = await preview({
  preview: { host: "127.0.0.1", port: 4186, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
async function verify(colorScheme) {
  const p = await browser.newPage({
    locale: "ru-RU",
    colorScheme,
    reducedMotion: "reduce",
    viewport: { width: 1280, height: 800 },
  });
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  p.setDefaultTimeout(4500);
  const el = (s) => p.locator(s);
  const text = (s) => p.getByText(s, { exact: true }).last();
  const click = (s) => text(s).click();
  const role = (index) => choose(el("header .user"), index);
  const reset = async () => {
    // Isolate independent cases in this test browser.
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    await el("tbody").waitFor();
  };
  const done = () =>
    el('dialog[aria-label="Выполняем действие…"]').waitFor({
      state: "detached",
    });
  const submit = async (s) => {
    await click(s);
    await p
      .locator("dialog[open] .confirm-actions button.primary")
      .last()
      .click();
    await done();
    await el("dialog").waitFor({ state: "detached" });
  };
  const close = async () => {
    const count = await el("dialog").count();
    await p.keyboard.press("Escape");
    await p.waitForFunction(
      (n) => document.querySelectorAll("dialog").length < n,
      count,
    );
  };
  const order = () =>
    el("aside button").filter({ hasText: "O-884261" }).click();
  const value = el(".form input[inputmode]").first();
  const history = () =>
    el("dialog button").filter({ hasText: "Расчёты ·" }).innerText();
  const row = (id) => el("tbody tr").filter({ hasText: "#" + id });
  await p.goto("http://127.0.0.1:4186");
  await login(p);
  assert.equal(await el(".app.dark").count(), Number(colorScheme === "dark"));
  assert.equal(await row(4816).locator("code.warn").count(), 1);
  assert.equal(await row(4814).locator("code.good").count(), 1);
  await p.keyboard.press("Control+k");
  for (const q of [
    "C-100482",
    "marta.kowalska@example.com",
    "+46700003030",
    "TX-93824",
    "O-884261",
    "#4821",
    "missing-example",
  ]) {
    await el("dialog input").fill(q);
    assert.equal(
      await el("dialog .result").count(),
      q === "missing-example" ? 0 : 1,
    );
  }
  await close();
  const approvals = el("nav button").filter({ hasText: "Согласования" });
  await el("nav a").filter({ hasText: "Ордера" }).focus();
  await p.keyboard.press("Tab");
  assert.ok(
    await approvals.evaluate(
      (b) =>
        b === document.activeElement &&
        getComputedStyle(b).outlineStyle !== "none",
    ),
  );
  assert.ok(await approvals.isDisabled());
  assert.match(await approvals.ariaSnapshot(), /Согласования.*disabled/);
  await el("[data-slot=tooltip-content]")
    .filter({ hasText: "Доступно тимлиду" })
    .waitFor();
  await p.keyboard.press("Enter");
  await p.keyboard.press("Space");
  assert.equal(await el("main h1").innerText(), "Очередь тикетов");
  await click("#4821");
  await el("aside button").filter({ hasText: "O-884260" }).click();
  await text("Создать корректировку").hover();
  await el("[data-slot=tooltip-content]")
    .filter({ hasText: "Нет расхождения" })
    .waitFor();
  await p.keyboard.press("Escape");
  await el("dialog [data-slot=tooltip-content]").waitFor({ state: "detached" });
  assert.equal(await el("dialog[open]").count(), 1);
  await close();
  await click("Очередь");
  await click("#4811");
  await click("Открыть полную карточку");
  await el("dialog button").filter({ hasText: "Корректировка" }).click();
  assert.match(await el(".form h2").innerText(), /#4811/);
  await close();
  await el("dialog button").filter({ hasText: "Корректировка" }).click();
  await value.fill("25");
  await choose(el(".form .drop-trigger").last(), "Возврат комиссии");
  await el(".form textarea").fill("Возврат по обращению клиента");
  await submit("Применить");
  assert.match(await el(".feed").innerText(), /Операция выполнена/);
  await click("Очередь");
  await click("#4821");
  assert.doesNotMatch(await el(".feed").innerText(), /Операция выполнена/);
  await click("Клиенты");
  for (const selector of ["tbody .person small", "tbody td.numeric"]) {
    assert.match(
      await el(selector)
        .first()
        .evaluate((x) => getComputedStyle(x).fontFamily),
      /monospace/,
    );
  }
  await el("tbody tr").filter({ hasText: "C-100482" }).click();
  await click("Корректировка");
  await el('.form [aria-label="Тикет"]').waitFor();
  await reset();
  await click("Ордера");
  await click("O-884261");
  await click("Создать корректировку");
  await click("Отправить на согласование");
  await el('.form [aria-label="Тикет"][aria-invalid=true]:focus').waitFor();
  await choose(el('.form [aria-label="Тикет"]'), "#4811 · Двойное списание");
  assert.ok(await text("Отправить на согласование").isEnabled());
  console.log(colorScheme, "ticket selection, SLA, keyboard OK");

  await reset();
  await click("#4821");
  await order();
  const original = await history();
  assert.match(original, /504 Timeout.*3/);
  await click("Создать корректировку");
  await value.fill("640,01");
  await click("Отправить на согласование");
  assert.equal(await value.getAttribute("aria-invalid"), "true");
  assert.match(await el(".form .field-error").innerText(), /640,00/);
  await value.fill("40,05");
  await submit("Применить");
  await order();
  assert.match(await el("dialog").innerText(), /599,95/);
  await click("Создать корректировку");
  assert.equal(await value.inputValue(), "599.95");
  await submit("Отправить на согласование");
  await order();
  assert.equal(await text("Создать корректировку").count(), 0);
  await click("Корректировка №303 · Ожидает");
  assert.ok(await text("Одобрить").isDisabled());
  await close();
  await close();
  await role(2);
  await click("Согласования");
  await click("303");
  await submit("Одобрить");
  await click("Очередь тикетов");
  await click("#4821");
  assert.match(await el("aside").innerText(), /982,10/);
  await order();
  assert.equal(await history(), original);
  assert.match(await el("dialog").innerText(), /Расхождение\s+€\s+0,00/);
  assert.equal(await el("dialog tbody tr").count(), 5);
  assert.equal(await text("Создать корректировку").count(), 0);
  console.log(
    colorScheme,
    "partial settlement, duplicate guard, callback history OK",
  );

  await reset();
  await click("#4821");
  await role(0);
  for (const reason of ["Первая", "Вторая"]) {
    await click("Корректировка");
    await choose(el(".form .drop-trigger").first(), "Списание");
    await value.fill("200");
    await choose(el(".form .drop-trigger").last(), "Другое");
    await el(".form textarea").fill(reason + " проверка доступного остатка");
    await submit("Отправить на согласование");
  }
  await role(2);
  await click("Согласования");
  await click("302");
  await submit("Одобрить");
  await click("303");
  assert.ok(await text("Одобрить").isDisabled());
  assert.match(
    await el("dialog .alert").innerText(),
    /Недостаточно средств.*142,10/,
  );
  await click("Отклонить");
  await el("dialog textarea[aria-invalid=true]:focus").waitFor();
  await el("dialog textarea").fill("Недостаточно средств");
  await submit("Отклонить");
  await click("Очередь тикетов");
  await click("#4821");
  assert.match(await el("aside").innerText(), /142,10/);
  console.log(colorScheme, "balance validation OK");

  await reset();
  await role(2);
  for (const id of [4819, 4818])
    await row(id).locator("[role=checkbox]").click();
  await choose(el('[aria-label="Сменить статус"]').first(), "Решён");
  await done();
  assert.match(await row(4818).innerText(), /Решён/);
  assert.match(await row(4819).innerText(), /Новый/);
  await click("#4819");
  assert.equal(
    await el("article .drop-trigger").filter({ hasText: "Новый" }).count(),
    0,
  );
  assert.equal(await el('article [aria-label^="Исполнитель"]').count(), 0);
  for (const label of ["Корректировка"])
    assert.ok(await text(label).isDisabled());
  await el("article textarea").fill("Проверили обращение");
  await click("Отправить");
  await done();
  await click("Внутренняя заметка");
  await el("article textarea").fill("Заметка для коллег");
  await click("Сохранить");
  await done();
  await click("Заметки");
  assert.match(await el("dialog").innerText(), /Ответ · Проверили обращение/);
  const pin = el("dialog .client-note")
    .filter({ hasText: "Заметка для коллег" })
    .locator("button");
  await pin.click();
  await done();
  await close();
  assert.equal(await el("aside .pinned-note").count(), 2);
  assert.match(
    await el("aside .pinned-note").first().innerText(),
    /Заметка для коллег/,
  );
  await click("Заметки");
  await pin.click();
  await done();
  await close();
  assert.equal(await el("aside .pinned-note").count(), 1);
  console.log(colorScheme, "account restriction, reply log, pinned notes OK");
  await reset();
  await role(3);
  await click("Согласования");
  await click("301");
  await click("Отклонить");
  await el("dialog textarea[aria-invalid=true]:focus").waitFor();
  await el("dialog textarea").fill("Нет основания для выдачи");
  await submit("Отклонить");
  await role(1);
  await el('button[aria-label^="Уведомления"]').click();
  await el("dialog button").filter({ hasText: "Отклонена" }).click();
  assert.match(await el(".feed").innerText(), /Нет основания для выдачи/);
  await click("Корректировка");
  await choose(el(".form .drop-trigger").last(), "Возврат комиссии");
  await el(".form textarea").fill("Возврат по обращению клиента");
  await value.fill("100");
  assert.ok(await text("Применить").isEnabled());
  await value.fill("100,01");
  assert.ok(await text("Отправить на согласование").isEnabled());
  await value.fill("150");
  await submit("Отправить на согласование");
  assert.match(
    await el(".feed .system").last().textContent(),
    /Отправлено на согласование · №302/,
  );
  await role(2);
  await click("Корректировка");
  await choose(el(".form .drop-trigger").last(), "Возврат комиссии");
  await el(".form textarea").fill("Возврат по обращению клиента");
  await value.fill("1000");
  assert.ok(await text("Применить").isEnabled());
  await value.fill("1000.01");
  assert.match(await el(".form .preview").innerText(), /Head/);
  await p.keyboard.press("Escape");
  await click("Сбросить изменения");
  console.log(colorScheme, "rejection, notification, resubmission, limits OK");
  await reset();
  await click("#4821");
  await order();
  await click("Создать корректировку");
  assert.equal(await value.inputValue(), "640");
  await submit("Отправить на согласование");
  await role(2);
  await click("Согласования");
  await click("302");
  await submit("Одобрить");
  await click("Аудит");
  assert.match(
    await el("tbody tr").first().innerText(),
    /Заявка одобрена[\s\S]*4821[\s\S]*640,00/,
  );
  await el("tbody tr").first().click();
  assert.match(await el(".feed").innerText(), /Заявка одобрена/);
  assert.match(await el("aside").innerText(), /982,10/);
  await click("Заметки");
  assert.match(await el("dialog").innerText(), /Заявка одобрена/);
  await close();
  await role(1);
  await choose(el('[aria-label="Шаблоны"]').first(), 2);
  await click("Отправить");
  await done();
  await choose(el("article .drop-trigger").first(), "Решён");
  await done();
  assert.match(
    await el(".feed").innerText(),
    /Корректировка выполнена[\s\S]*Статус · Решён/,
  );
  console.log(colorScheme, "full settlement, audit, reply and resolution OK");
  assert.deepEqual(errors, []);
  await p.close();
}
try {
  await Promise.all(["light", "dark"].map(verify));
} finally {
  await browser.close();
  server.httpServer.close();
}
