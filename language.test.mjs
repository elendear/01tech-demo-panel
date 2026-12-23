import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
import { login } from "./login.test-utils.mjs";

const server = await preview({ preview: { host: "127.0.0.1", port: 4196 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const colorScheme of ["dark", "light"]) {
    const p = await browser.newPage({
      locale: "ru-RU",
      colorScheme,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4000);
    const click = (text) => p.getByText(text, { exact: true }).first().click();
    const button = p.locator("button.language-switch");
    async function switchTo(lang) {
      assert.equal(await button.count(), 1);
      assert.equal(await button.innerText(), lang === "RU" ? "EN" : "RU");
      await button.click();
      assert.equal(await button.innerText(), lang);
    }
    await p.goto(server.resolvedUrls.local[0]);
    await switchTo("EN");
    await p.getByRole("heading", { name: "Staff sign-in" }).waitFor();
    await switchTo("RU");
    await login(p);
    await switchTo("EN");
    await click("Start demo");
    await click("#4819");
    const input = p.locator("article textarea");
    await input.fill("Тест");
    await switchTo("RU");
    await p.getByText("Связанные тикеты").waitFor();
    await switchTo("EN");
    await p.reload();
    await p.getByText("Related tickets").waitFor();
    assert.equal(await p.locator("html").getAttribute("lang"), "en");
    assert.equal(await input.inputValue(), "Тест");
    await click("Queue");
    for (const page of [
      "Ticket queue",
      "Clients",
      "Orders",
      "Portfolios",
      "Audit log",
    ]) {
      await p.locator("nav").getByText(page, { exact: true }).click();
      await p.locator("tbody").waitFor();
      assert.doesNotMatch(await p.locator("body").innerText(), /[а-яё]/i);
    }
    await p.close();
    console.log(colorScheme, "RU / EN OK");
  }
} finally {
  await browser.close();
  await server.close();
}
