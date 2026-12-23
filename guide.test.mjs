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
      locale: "ru-RU",
      colorScheme,
      reducedMotion: colorScheme === "dark" ? "no-preference" : "reduce",
      viewport: { width: 1280, height: 768 },
    });
    p.setDefaultTimeout(4000);
    const el = (s) => p.locator(s);
    const click = (s) => p.getByText(s, { exact: true }).last().click();
    const menu = () =>
      el("nav button").filter({ hasText: "Задания демо" }).click();
    const bar = el(".guide-bar");
    const panel = el(".guide-panel");
    const role = (i) => choose(el("header .user"), i);
    const submit = async (label) => {
      await click(label);
      await p
        .locator("dialog[open] .confirm-actions button.primary")
        .last()
        .click();
      await el("dialog").first().waitFor({ state: "detached" });
    };
    const advance = async (step) => {
      await bar.getByText("Задание выполнено").waitFor();
      assert.equal(await bar.getAttribute("data-success"), "true");
      assert.equal(
        await el(".guide-success").evaluate(
          (e) => getComputedStyle(e).animationName,
        ),
        colorScheme === "dark" ? "guide-complete" : "none",
      );
      if (step === 1) await p.reload();
      if (step < 7) await bar.getByText(`${step + 1} / 7`).waitFor();
      else await panel.waitFor();
    };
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
    await click("#4818");
    await el('[aria-label="Параметры демо"]').first().click();
    await el('[aria-label="Ошибка следующего действия"]').click();
    await el('[aria-label="Параметры демо"]').first().click();
    await click("На себя");
    await el(".toast").getByText("Повторить").waitFor();
    assert.equal(await bar.getAttribute("data-success"), "false");
    await click("Повторить");
    await advance(1);
    await click("Очередь");
    await click("Пропустить");
    await bar.getByText("Проверка начисления").waitFor();
    await menu();
    await el(".guide-list button").nth(1).click();
    await click("#4821");
    await el("aside button").filter({ hasText: "O-884261" }).click();
    await click("Создать корректировку");
    await submit("Отправить на согласование");
    await advance(2);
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
    await el(".guide-list button").nth(2).click();
    await role(2);
    await click("Согласования");
    await click("301");
    await p.keyboard.press("Escape");
    assert.equal(await bar.getAttribute("data-success"), "false");
    await click("302");
    await submit("Одобрить");
    await advance(3);
    await role(1);
    await click("#4819");
    await click("Внутренняя заметка");
    await el("article textarea").fill("Только для коллег");
    await click("Сохранить");
    await el(".feed").getByText("Только для коллег").waitFor();
    assert.equal(await bar.getAttribute("data-success"), "false");
    await click("Ответ клиенту");
    await el("article textarea").fill("Подтвердите источник средств.");
    await el("article textarea").press("Enter");
    await advance(4);
    await role(3);
    await click("Согласования");
    await click("301");
    await el("dialog textarea").fill("Комиссия соответствует тарифу");
    await submit("Отклонить");
    await advance(5);
    await role(2);
    await click("Очередь тикетов");
    await el(".tabs button").filter({ hasText: "Неназначенные" }).click();
    await el('[aria-label="Выбрать все"]').click();
    await choose(el('[aria-label="Назначить"]').first(), "Игорь Петров");
    await advance(6);
    await role(3);
    await click("Аудит");
    await click("Заявка одобрена");
    await advance(7);
    assert.match(await panel.innerText(), /Все задания выполнены/);
    for (const step of [2, 3, 5]) {
      await el(".guide-list button")
        .nth(step - 1)
        .click();
      await bar.getByText("Дальше").waitFor();
      assert.equal(await bar.getByText("Снять отметку").count(), 0);
      await menu();
    }
    await p.setViewportSize({ width: 320, height: 560 });
    await check();
    await el(".guide-list button").first().click();
    await check();
    await p.setViewportSize({ width: 1280, height: 768 });
    await click("Сбросить демо");
    await p
      .locator("dialog[open] .confirm-actions button.primary")
      .last()
      .click();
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
