import { chromium } from "playwright-core";
import { preview } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4198, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
const dir = "audit-output";
mkdirSync(dir, { recursive: true });
const findings = [],
  seen = new Set();
try {
  for (const theme of ["light", "dark"]) {
    const p = await browser.newPage({
      viewport: { width: 1280, height: 768 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4500);
    await p.goto("http://127.0.0.1:4198");
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const el = (s) => p.locator(s),
      click = (s) => el(s).first().click(),
      by = (x) => p.getByText(x, { exact: true }).last().click(),
      esc = async () => {
        const n = await el("dialog").count();
        await p.keyboard.press("Escape");
        await p.waitForFunction(
          (count) => document.querySelectorAll("dialog").length < count,
          n,
        );
      };
    await el("tbody").waitFor();
    if (theme === "dark") await click(".theme");
    async function check(name) {
      await p.mouse.move(1, 1);
      await p.waitForTimeout(170);
      await p.screenshot({ path: dir + "/" + theme + "-" + name + ".png" });
      const data = await p.evaluate(async () => {
        const root =
          [...document.querySelectorAll("dialog")].at(-1) || document;
        const overflow = [
          ...root.querySelectorAll(
            "button,.scroll,.wrap,.tools,aside,.workspace,.form,.box,article,nav,header",
          ),
        ]
          .filter(
            (x) =>
              !(x.matches(".scroll") && innerWidth < 1200) &&
              x.scrollWidth > x.clientWidth + 2 &&
              x.clientWidth &&
              !x.closest("[inert]"),
          )
          .map((x) => [x.className, x.scrollWidth - x.clientWidth]);
        if (document.documentElement.scrollWidth > innerWidth)
          overflow.push([
            "document",
            document.documentElement.scrollWidth - innerWidth,
          ]);
        const result = await axe.run(root, {
          runOnly: {
            type: "tag",
            values: [
              "wcag2a",
              "wcag2aa",
              "wcag21a",
              "wcag21aa",
              "wcag22aa",
              "best-practice",
            ],
          },
        });
        return {
          overflow,
          violations: result.violations.map((v) => [
            v.id,
            v.nodes.map((n) => [n.target.join(" "), n.failureSummary]),
          ]),
        };
      });
      findings.push({ theme, name, ...data });
      if (data.overflow.length) console.log(theme, name, data.overflow);
      for (const [id, nodes] of data.violations)
        for (const [target, msg] of nodes) {
          let key = theme + id + msg;
          if (!seen.has(key)) {
            seen.add(key);
            console.log(theme, name, id, target, msg.slice(0, 125));
          }
        }
    }
    await check("queue");
    for (let i = 1; i < 5; i++) {
      await click('[aria-label="Параметры демо"]');
      await el(".swatch").nth(i).click();
      await click('[aria-label="Параметры демо"]');
      await check("accent-" + i);
    }
    await click('[aria-label="Параметры демо"]');
    await click(".swatch");
    await click('[aria-label="Параметры демо"]');
    const brands = el("header select").first();
    await brands.selectOption("NordBet");
    await check("nordbet");
    await brands.selectOption("LuckyFjord");
    await check("luckyfjord");
    await brands.selectOption("");
    await p.keyboard.press("j");
    await p.keyboard.press("j");
    await p.keyboard.press("Enter");
    await el(".workspace").waitFor();
    await by("Очередь");
    if (
      !(await el("tbody tr:focus")
        .innerText()
        .then((s) => s.includes("4820")))
    )
      throw Error("Return focus");
    await p.keyboard.press("k");
    await p.keyboard.press("Enter");
    await el(".workspace").waitFor();
    await by("Очередь");
    await click(".tools .primary");
    await click("tbody input");
    await check("bulk");
    await el("tbody input").first().uncheck();
    await p.keyboard.press("Control+k");
    if (!(await el("dialog input:focus").count()))
      throw Error("Keyboard search");
    await el("dialog input").fill("P-100482");
    await p.keyboard.press("Enter");
    await el('dialog[aria-label="Игрок"]').waitFor();
    await esc();
    await el(".search input").fill("zzzzz");
    await check("empty");
    await el(".search input").fill("");
    await by("#4821");
    await check("ticket");
    await click("aside .link");
    await check("player");
    for (const [i, name] of [
      [3, "bonuses"],
      [4, "limits"],
      [5, "tickets"],
      [6, "notes"],
      [7, "player-audit"],
    ]) {
      await el("dialog .wraprow button").nth(i).click();
      await check(name);
    }
    await by("Кошелёк и транзакции");
    await check("wallet");
    await click("dialog tbody tr");
    await check("transaction");
    await esc();
    await by("Игровая история");
    await check("history");
    await el("dialog select").first().selectOption("1");
    await by("R-884261");
    await check("round");
    await esc();
    if ((await el("dialog select").first().inputValue()) !== "1")
      throw Error("Period reset");
    await esc();
    await by("Корректировка");
    await check("form");
    await el(".form input").fill("-1");
    await check("invalid");
    await el(".form input").fill("1250");
    await check("threshold");
    await esc();
    await by("Выдать бонус");
    await check("bonus");
    await esc();
    await by("Очередь");
    await by("#4819");
    await check("blocked");
    await click('[aria-label="Параметры демо"]');
    await check("demo-tools");
    await click('[aria-label="Параметры демо"]');
    await click('button[aria-label^="Уведомления"]');
    await check("notifications");
    await esc();
    await click(".global");
    await check("search");
    if (!(await el("dialog input:focus").count())) throw Error("search focus");
    await esc();
    await p.setViewportSize({ width: 640, height: 384 });
    await check("zoom-ticket");
    await p.setViewportSize({ width: 320, height: 560 });
    await check("narrow-ticket");
    await by("Очередь");
    await check("narrow-queue");
    await by("#4821");
    await by("Корректировка");
    await check("narrow-form");
    await esc();
    await click(".global");
    await p.setViewportSize({ width: 320, height: 560 });
    await check("narrow-search");
    await esc();
    await p.setViewportSize({ width: 1280, height: 768 });
    await el('[aria-label="Роль"]').selectOption({ index: 2 });
    for (const [i, page] of [
      [2, "players"],
      [3, "rounds"],
      [4, "approvals"],
      [5, "audit"],
    ]) {
      await click("nav button:nth-of-type(" + i + ")");
      await check(page);
      if (i === 4) {
        await by("300");
        await check("head");
        await esc();
        await by("301");
        await check("request");
        await by("Одобрить");
        await check("confirm");
        await esc();
        await esc();
      }
    }
    await p.close();
  }
} finally {
  writeFileSync(dir + "/report.json", JSON.stringify(findings, null, 2));
  await browser.close();
  server.httpServer.close();
}
if (seen.size || findings.some((x) => x.overflow.length)) process.exitCode = 1;
console.log(findings.length, "screens");
