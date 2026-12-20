import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
import { login } from "./login.test-utils.mjs";
import { choose } from "./dropdown.test-utils.mjs";

const server = await preview({ preview: { host: "127.0.0.1", port: 4199 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    reducedMotion: "reduce",
    colorScheme: "dark",
  });
  p.setDefaultTimeout(7500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const draft = p.locator("article textarea");
  const incoming = p.locator(".feed .player");
  const typing = p.locator(".feed .typing");
  const template = (index, label = "Шаблоны") =>
    choose(p.locator(`[aria-label="${label}"]`), index);
  await p.goto(server.resolvedUrls.local[0]);
  await login(p);
  await p.getByText("#4821", { exact: true }).first().click();
  await template(0);
  await draft.press("Enter");
  await typing.waitFor();
  await p.reload();
  await incoming.nth(1).waitFor();
  assert.match(
    await incoming.nth(1).innerText(),
    /Polar Rush.*640,00.*R-884261/s,
  );
  await incoming.nth(1).getByRole("button", { name: "R-884261" }).click();
  await p.locator("dialog").first().waitFor();
  await p.keyboard.press("Escape");
  await click("Внутренняя заметка");
  await template(3);
  await click("Сохранить");
  await p.locator(".feed .note").waitFor();
  assert.equal(await typing.count(), 0);
  await click("Ответ игроку");
  await draft.fill("Проверяю.");
  await draft.press("Enter");
  await p.locator(".feed .reply").nth(1).waitFor();
  assert.equal(await typing.count(), 0);
  for (const index of [1, 2, 3]) {
    await template(index);
    await click("Отправить");
    await p
      .locator(".feed .reply")
      .nth(index + 1)
      .waitFor();
  }
  await p.locator(".language-switch").click();
  await template(4, "Templates");
  await draft.press("Enter");
  await incoming.nth(5).waitFor();
  await typing.waitFor({ state: "detached" });
  await p.reload();
  await incoming.nth(5).waitFor();
  assert.equal(await incoming.count(), 6);
  assert.equal(await p.locator(".shift strong").last().innerText(), "6");
  assert.match(await incoming.nth(5).innerText(), /Which requirement/);
  await p.locator(".language-switch").click();
  assert.match(
    (await incoming.allInnerTexts()).join(" "),
    /подожду здесь.*баланс прежний.*на почту.*какое именно условие/s,
  );
  const bell = p.locator('header button[aria-label^="Уведомления"]');
  const badge = p.locator("header .notice-count");
  const alert = p.locator(".reply-alert .reply-notice");
  const inbox = p.locator(".inbox .reply-notice");
  const row = p.locator("tbody tr").filter({ hasText: "#4821" });
  const dot = row.locator(".unread-dot");
  const leaveReply = async () => {
    await template(1);
    await draft.press("Enter");
    await typing.waitFor();
    await click("Очередь");
  };
  await bell.click();
  await p.locator(".inbox").waitFor();
  assert.equal(await inbox.count(), 0, "Viewed replies stay read");
  await p.keyboard.press("Escape");
  await leaveReply();
  await p.locator("tbody").getByText("#4820", { exact: true }).click();
  await draft.fill("Черновик другого тикета");
  await alert.waitFor();
  assert.match(await alert.innerText(), /Marta Kowalska.*4821.*подожду здесь/s);
  assert.equal(await badge.innerText(), "1");
  assert.equal(await draft.inputValue(), "Черновик другого тикета");
  await click("Скрыть уведомление");
  assert.equal(await alert.count(), 0);
  assert.equal(await badge.innerText(), "1");
  await click("Очередь");
  await dot.waitFor();
  await p.reload();
  await dot.waitFor();
  await p.locator(".language-switch").click();
  await p.locator('header button[aria-label^="Notifications"]').click();
  assert.match(await inbox.innerText(), /New message from Marta.*I’ll wait/s);
  await p.keyboard.press("Escape");
  await dot.waitFor();
  await p.locator(".language-switch").click();
  await bell.click();
  await inbox.click();
  await incoming.nth(6).waitFor();
  assert.equal(await badge.count(), 0);
  await leaveReply();
  await choose(p.locator("header .user"), 2);
  await p.waitForTimeout(3800);
  assert.equal(await p.locator(".unread-dot").count(), 0);
  await choose(p.locator("header .user"), 1);
  await dot.waitFor();
  await row.click();
  await incoming.nth(7).waitFor();
  await click("Очередь");
  await p.reload();
  await row.waitFor();
  assert.equal(await badge.count(), 0);
  assert.equal(await dot.count(), 0);
  await row.click();
  await leaveReply();
  await alert.click();
  await incoming.nth(8).waitFor();
  assert.equal(await badge.count(), 0);
  console.log("Unread replies, alerts, inbox, roles and read state OK");
  assert.deepEqual(errors, []);
  console.log("Player replies, links, reload, notes, shift count and RU/EN OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
