import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
import { login } from "./login.test-utils.mjs";
import { choose } from "./dropdown.test-utils.mjs";

const server = await preview({ preview: { host: "127.0.0.1", port: 4199 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const colorScheme of ["light", "dark"]) {
    const p = await browser.newPage({
      locale: "ru-RU",
      colorScheme,
      viewport: { width: 1545, height: 1261 },
    });
    p.setDefaultTimeout(4500);
    const el = (selector) => p.locator(selector);
    const click = (name) => p.getByText(name, { exact: true }).last().click();
    const role = (index) => choose(el("header .user"), index);
    const press = (key) => p.keyboard.press(key);
    const draft = el("article textarea");
    const amount = el(".form input[inputmode]");
    const comment = el(".form textarea");
    const closed = () => el("dialog").first().waitFor({ state: "detached" });
    await p.goto(server.resolvedUrls.local[0]);
    await login(p);

    await click("Фильтры");
    await choose(el('button[aria-label="Тариф"]'), "Basic");
    await choose(el('button[aria-label="Исполнитель"]'), "Игорь Петров");
    await click("Фильтры");
    await p.reload();
    await el(".applied-filters").waitFor();
    await el("tbody").waitFor();
    assert.equal(await el(".applied-filters button").count(), 2);
    await el(".applied-filters button").filter({ hasText: "Игорь" }).click();
    assert.equal(await el("tbody tr").count(), 6);
    await el(".applied-filters button").click();
    assert.equal(await el("tbody tr").count(), 15);

    await click("Клиенты");
    await el(".search input").fill("+46 70 000 30 30");
    assert.equal(await el("tbody tr").count(), 1);
    await press("Control+k");
    const search = el("dialog input");
    await search.fill("+46 70 000 30 30");
    assert.match(await el(".result").innerText(), /Marta Kowalska/);
    await search.fill("Xetra");
    assert.match(
      await el(".result").first().innerText(),
      /Marta Kowalska.*\d\d:\d\d/,
    );
    assert.equal(await el(".result kbd:visible").count(), 1);
    const id = (await el(".result").nth(1).innerText()).split(" ")[0];
    await press("ArrowDown");
    await press("ArrowDown");
    await press("Enter");
    await el("dialog h2").filter({ hasText: id }).waitFor();
    await press("Escape");
    await closed();
    await press("Control+k");
    await search.fill("#4821");
    await press("Enter");
    await draft.fill("Игорь — ответ");
    await click("Внутренняя заметка");
    await draft.fill("Игорь — заметка");
    await role(2);
    assert.equal(await draft.inputValue(), "");
    await draft.fill("Мария — заметка");
    await click("Ответ клиенту");
    await draft.press("Enter");
    await el('article textarea[aria-invalid="true"]').waitFor();
    await draft.fill("Мария — ответ");
    await p.reload();
    await draft.waitFor();
    for (const [index, name] of [
      [1, "Игорь"],
      [2, "Мария"],
    ]) {
      await role(index);
      assert.equal(await draft.inputValue(), name + " — ответ");
      await click("Внутренняя заметка");
      assert.equal(await draft.inputValue(), name + " — заметка");
      await click("Ответ клиенту");
    }

    await click("Корректировка");
    await amount.fill("1 2,3");
    await el(".form button[type=submit]").click();
    assert.equal(await amount.getAttribute("aria-invalid"), "true");
    for (const value of [
      "1 000,00",
      "1\u00a0000.00",
      "1\u202f000",
      "1000,00",
    ]) {
      await amount.fill(value);
      assert.match(await el(".preview").innerText(), /1\s342,10/);
    }
    await comment.fill("Данные корректировки");
    await p.reload();
    await comment.waitFor();
    for (const close of [
      () => press("Escape"),
      () => el('dialog button[aria-label="Назад"]').click(),
      () => el('dialog button[aria-label="Закрыть"]').click(),
      () => p.mouse.click(100, 300),
    ]) {
      await close();
      await click("Продолжить редактирование");
      assert.equal(await comment.inputValue(), "Данные корректировки");
      assert.equal(await amount.inputValue(), "1000,00");
    }
    await press("Escape");
    await click("Сбросить изменения");
    await closed();
    await click("Корректировка");
    assert.equal(await comment.inputValue(), "");
    assert.equal(await amount.inputValue(), "");
    await press("Escape");
    await closed();
    await p.close();
    console.log(
      colorScheme,
      "filters, phone, order search, role drafts, amounts and discard OK",
    );
  }
} finally {
  await browser.close();
  await server.close();
}
