import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
import { choose } from "./dropdown.test-utils.mjs";
import { login } from "./login.test-utils.mjs";

const server = await preview({ preview: { host: "127.0.0.1", port: 4198 } });
const browser = await chromium.launch({ channel: "chrome" });
async function check(colorScheme, en) {
  const page = await browser.newPage({
    locale: "ru-RU",
    colorScheme,
    viewport: { width: 1440, height: 820 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(5000);
  const el = (s) => page.locator(s);
  const click = (ru, english) =>
    page
      .getByText(en ? english : ru, { exact: true })
      .last()
      .click();
  async function errors(count, first) {
    const invalid = el('[aria-invalid="true"]');
    assert.equal(await invalid.count(), count);
    assert.equal(await el(".field-error").count(), count);
    if (first)
      assert.ok(await first.evaluate((e) => e === document.activeElement));
    for (const field of await invalid.all()) {
      const message = await field.evaluate(
        (e) =>
          document.getElementById(e.getAttribute("aria-describedby"))
            ?.innerText,
      );
      assert.ok(message);
      assert.equal(/[а-яё]/i.test(message), !en, message);
    }
  }
  // Keep the system clipboard untouched.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value) => {
          window.copied = value;
        },
      },
    });
  });
  await page.goto(server.resolvedUrls.local[0]);
  if (en) await el(".language-switch").click();
  const email = el("#login-email");
  await el(".login-password button").hover();
  await el('[data-slot="tooltip-content"]').waitFor();
  await page.mouse.move(0, 0);
  await el('[data-slot="tooltip-content"]').waitFor({ state: "hidden" });
  await email.press("Enter");
  await errors(2, email);
  await email.fill("invalid");
  await el(".login-main .primary").click();
  await errors(2, email);
  if (en) await el(".language-switch").click();
  await login(page);
  if (en) await el(".language-switch").click();

  await el("nav button")
    .filter({ hasText: en ? "Demo tasks" : "Задания демо" })
    .click();
  const feedback = el(".guide-panel textarea");
  await click("Скопировать отзыв", "Copy feedback");
  await errors(1, feedback);
  assert.equal(await page.evaluate(() => window.copied), undefined);
  await feedback.fill("Feedback");
  await errors(0);
  await click("Скопировать отзыв", "Copy feedback");
  assert.equal(await page.evaluate(() => window.copied), "Feedback");
  await page.keyboard.press("Escape");
  await el("dialog").waitFor({ state: "detached" });
  await click("#4821", "#4821");
  const draft = el("article textarea");
  await draft.fill("   ");
  await draft.press("Enter");
  await errors(1, draft);
  await draft.fill("Reply test");
  await errors(0);
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await el(".feed").getByText("Reply test").waitFor();
  assert.equal(await el(".feed").getByText("Reply test").count(), 1);
  await click("Внутренняя заметка", "Internal note");
  await click("Сохранить", "Save");
  await errors(1, draft);
  await draft.fill("Note test");
  await click("Сохранить", "Save");
  await el(".feed").getByText("Note test").waitFor();
  await errors(0);

  await click("Корректировка", "Adjustment");
  const amount = el(".form input[inputmode]");
  const submit = el(".form button[type=submit]");
  await submit.click();
  await errors(3, amount);
  assert.equal(await el("dialog").count(), 1);
  await amount.fill("25");
  await el(".form textarea").fill("Adjustment test with full comment");
  await amount.press("Enter");
  const reason = el(".form .drop-trigger").last();
  await errors(1, reason);
  await choose(reason, 1);
  await errors(0);
  assert.equal(await amount.inputValue(), "25");
  await submit.click();
  await page
    .locator("dialog[open] .confirm-actions button.primary")
    .last()
    .click();
  await el("dialog").first().waitFor({ state: "detached" });
  await click("Корректировка", "Adjustment");
  await choose(el(".form .drop-trigger").first(), en ? "Debit" : "Списание");
  await amount.fill("10000");
  await submit.click();
  await errors(3, amount);
  await amount.fill("10");
  await errors(2);
  await page.keyboard.press("Escape");
  await click("Сбросить изменения", "Discard changes");
  await el("dialog").waitFor({ state: "detached" });
  await choose(el("header .user"), 3);
  await click("Согласования", "Approvals");
  await click("301", "301");
  await click("Отклонить", "Reject");
  const comment = el("dialog textarea");
  await errors(1, comment);
  await comment.fill("Not eligible");
  await errors(0);
  await click("Отклонить", "Reject");
  await page
    .locator("dialog[open] .confirm-actions button.primary")
    .last()
    .click();
  await el("dialog").first().waitFor({ state: "detached" });
  await page.close();
  console.log(colorScheme, en ? "EN" : "RU", "field errors and submission OK");
}
try {
  for (const en of [false, true])
    await Promise.all(["dark", "light"].map((theme) => check(theme, en)));
} finally {
  await browser.close();
  await server.close();
}
