import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
import { login } from "./login.test-utils.mjs";
const production = process.argv.includes("--production");
const server = production
  ? null
  : await preview({
      preview: { host: "127.0.0.1", port: 4192, strictPort: true },
    });
const browser = await chromium.launch({ channel: "chrome" });
async function checkTheme(p) {
  const button = p.locator("button.theme");
  const { x, y, width, height } = await button.boundingBox();
  let dark = (await button.getAttribute("aria-pressed")) === "true";
  const check = async () => {
    dark = !dark;
    assert.equal(await button.getAttribute("aria-pressed"), String(dark));
    assert.equal(await p.locator(".app.dark").count(), Number(dark));
    assert.equal(await button.locator(dark ? ".lucide-sun" : ".lucide-moon").count(), 1);
  };
  await button.hover();
  await p.locator("[data-slot=tooltip-content]").waitFor();
  // Press near the top edge long enough for any active styles to take effect.
  await p.mouse.click(x + width / 2, y + 0.5, { delay: 200 });
  await check();
  for (let i = 0; i < 6; i++) {
    await p.mouse.click(x + width / 2, y + height / 2);
    await check();
  }
  await button.press("Space");
  await check();
  await button.press("Enter");
  await check();
  await p.reload();
  await button.waitFor();
  assert.equal(await button.getAttribute("aria-pressed"), String(dark));
  await button.click();
  await check();
}
try {
  for (const colorScheme of ["dark", "light"]) {
    const p = await browser.newPage({
      colorScheme,
      viewport: { width: colorScheme === "dark" ? 1280 : 360, height: 720 },
    });
    p.setDefaultTimeout(6000);
    await p.goto(
      production ? "https://01tech-demo.vercel.app/" : "http://127.0.0.1:4192/",
    );
    await p.locator("#login-email").waitFor();
    const formOpacity = await p.locator(".login-main").evaluate((main) =>
      main.getAnimations().some(a => a.transitionProperty === "opacity")
        ? "transitioning"
        : getComputedStyle(main).opacity,
    );
    assert.equal(formOpacity, "1", "Login must be fully visible on first paint");
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    const issues = await p.evaluate(async () =>
      (await axe.run()).violations.map((v) => [v.id, v.nodes[0].target]),
    );
    console.log(colorScheme, issues);
    if (!production)
      await p
        .locator(".login-main form")
        .screenshot({ path: "audit-output/" + colorScheme + "-login.png" });
    if (!production) await checkTheme(p);
    await p.locator("#login-email").fill("igor@example.com");
    await p.locator("#login-password").fill("wrong");
    await p.getByLabel("Показать пароль").click();
    assert.equal(
      await p.locator("#login-password").getAttribute("type"),
      "text",
    );
    await p.getByLabel("Скрыть пароль").click();
    await p.locator("#login-password").press("Enter");
    await p.getByRole("alert").waitFor();
    assert.equal(await p.locator("tbody").count(), 0);
    await login(p);
    assert.equal(await p.locator("tbody tr").count(), 15);
    if (!production && colorScheme === "dark") await checkTheme(p);
    await p.reload();
    await p.locator("header .user").click();
    await p.getByText("Выйти", { exact: true }).click();
    await p.locator("#login-email").waitFor();
    await p.reload();
    await login(p);
    await p.close();
    assert.deepEqual(issues, []);
  }
  console.log("Login, reload, logout, re-entry OK");
} finally {
  await browser.close();
  server?.httpServer.close();
}
