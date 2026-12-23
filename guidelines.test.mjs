import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
import { login } from "./login.test-utils.mjs";
import { choose } from "./dropdown.test-utils.mjs";

const server = await preview({ preview: { host: "127.0.0.1", port: 4217 } });
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const colorScheme of ["dark", "light"]) {
    const ctx = await browser.newContext({
      colorScheme,
      locale: "en-US",
      reducedMotion: "reduce",
      viewport: { width: 1360, height: 800 },
    });
    ctx.setDefaultTimeout(5000);
    const p = await ctx.newPage();
    const el = (s) => p.locator(s);
    const click = (t) => p.getByText(t, { exact: true }).last().click();
    const focused = (locator) =>
      locator.evaluate((e) => document.activeElement === e);
    const key = (k) => p.keyboard.press(k);
    const guide = (page) =>
      page.locator("nav button").filter({ hasText: "Задания демо" }).click();
    await p.goto(url);
    await el("#login-email").waitFor();
    assert.equal(await el("html").getAttribute("lang"), "en");
    assert.equal(await el("#login-email").getAttribute("spellcheck"), "false");
    assert.equal(
      await el('meta[name="theme-color"]').getAttribute("content"),
      colorScheme === "dark" ? "#141519" : "#f6f7f9",
    );
    await el(".language-switch").click();
    await p.reload();
    await login(p);
    assert.equal(await el("html").getAttribute("lang"), "ru");
    await key("Tab");
    assert.ok(await focused(el(".skip")));
    await key("Enter");
    assert.ok(await focused(el("#main-content")));
    await p.getByText("Начать демо", { exact: true }).press("Enter");
    assert.ok(await focused(el(".guide-position")));
    await click("Ордера");
    assert.equal(await el("tbody tr").count(), 25);
    assert.equal(await el('tbody tr a[tabindex="0"]').count(), 1);
    await el("input[name=list-search]").fill("private@example.com");
    assert.ok(!p.url().includes("private"));
    await el("input[name=list-search]").clear();
    await click("Следующая страница");
    assert.match(p.url(), /page=2/);
    await el("tbody tr a").first().focus();
    await key("ArrowDown");
    const second = el("tbody tr").nth(1);
    assert.ok(await focused(second.locator("a")));
    const id = await second.locator("a").innerText();
    await key("Enter");
    await el("dialog").waitFor();
    assert.ok(p.url().includes(id));
    const deep = p.url();
    await key("Escape");
    await el("dialog").waitFor({ state: "detached" });
    assert.ok(await focused(second.locator("a")));
    await p.goBack();
    await el("dialog").waitFor();
    assert.equal(p.url(), deep);
    await p.goForward();
    await el("dialog").waitFor({ state: "detached" });
    const b = await ctx.newPage();
    await b.goto(deep);
    await login(b);
    assert.ok((await b.locator("dialog").innerText()).includes(id));
    await b.keyboard.press("Escape");
    await b.locator("dialog").waitFor({ state: "detached" });
    const restricted = await ctx.newPage();
    await restricted.goto(url + "?section=approvals&request=300");
    await login(restricted);
    assert.equal(await restricted.locator("dialog").count(), 0);
    assert.match(restricted.url(), /section=queue/);
    await restricted.close();
    await choose(el("header .user"), 2);
    await click("Согласования");
    await el("input[name=min]").fill("100");
    await el("input[name=max]").fill("10");
    assert.equal(await el("input[aria-invalid=true]").count(), 2);
    await el("#amount-error").waitFor();
    await el("input[name=max]").fill("200");
    assert.equal(await el("[aria-invalid=true]").count(), 0);
    await click("Сбросить фильтры");
    await click("301");
    const comment = el(".decision textarea");
    await comment.fill("Нужны подробности");
    for (const leave of [
      () => key("Escape"),
      () => el('dialog [aria-label="Закрыть"]').first().click(),
      () => el('dialog [aria-label="Назад"]').first().click(),
      () => p.mouse.click(5, 5),
      () => el("dialog button.link").first().click(),
      () => p.goBack(),
    ]) {
      await leave();
      await click("Продолжить редактирование");
      await el(".decision textarea:focus").waitFor();
      assert.equal(await comment.inputValue(), "Нужны подробности");
      assert.match(p.url(), /request=301/);
    }
    await key("Escape");
    await click("Сбросить изменения");
    await el("dialog").waitFor({ state: "detached" });
    await guide(p);
    await guide(b);
    await el(".guide-panel textarea").fill("Сохранить при смене роли");
    await b.keyboard.press("Escape");
    await choose(b.locator("header .user"), 3);
    await b.close();
    await p.close();
    const fresh = await ctx.newPage();
    await fresh.goto(url);
    await login(fresh);
    await guide(fresh);
    assert.equal(
      await fresh.locator(".guide-panel textarea").inputValue(),
      "Сохранить при смене роли",
    );
    await fresh.keyboard.press("Escape");
    await fresh.getByText("#4821", { exact: true }).first().click();
    await fresh.locator("article").waitFor();
    await fresh.locator(".language-switch").click();
    assert.match(
      await fresh.locator(".feed time").first().innerText(),
      /\d\d\/\d\d\/\d{4}/,
    );
    assert.match(await fresh.locator("body").innerText(), /€342\.10/);
    await ctx.close();
    console.log(colorScheme, "guidelines OK");
  }
} finally {
  await browser.close();
  await server.close();
}
