import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
import { login } from "./login.test-utils.mjs";
import { choose } from "./dropdown.test-utils.mjs";

const server = await preview({ preview: { host: "127.0.0.1", port: 4197 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const colorScheme of ["dark", "light"]) {
    const page = await browser.newPage({
      colorScheme,
      reducedMotion: "no-preference",
      viewport: { width: 1703, height: 1261 },
    });
    page.setDefaultTimeout(4000);
    const dialog = page.locator("dialog[open]").last();
    const click = (text) =>
      page.getByText(text, { exact: true }).last().click();
    const close = async () => {
      const count = await page.locator("dialog").count();
      await page.keyboard.press("Escape");
      await page
        .locator("dialog")
        .nth(count - 1)
        .waitFor({ state: "detached" });
    };
    async function checkFields() {
      const fields = dialog.locator(
        '.drop-trigger, input[data-slot="input"], textarea',
      );
      await fields.first().waitFor();
      const title = await dialog.getAttribute("aria-label");
      for (const field of await fields.all()) {
        await field.hover();
        const before = await field.boundingBox();
        const dropdown = await field.evaluate((el) =>
          el.matches(".drop-trigger"),
        );
        // Focus can scroll the outer dialog for just a few frames before
        // the popup repositions. Comparing only the end states misses it.
        const monitor = await field.evaluateHandle((el) => {
          const panel = el.closest("dialog");
          const start = el.getBoundingClientRect();
          let frame;
          let issue;
          function measure() {
            const rect = el.getBoundingClientRect();
            if (
              panel.scrollLeft ||
              panel.scrollTop ||
              rect.x !== start.x ||
              rect.y !== start.y ||
              rect.width !== start.width ||
              rect.height !== start.height
            ) {
              issue = `Field moved by ${rect.x - start.x}, ${rect.y - start.y}px`;
              return;
            }
            for (const popup of panel.querySelectorAll(".drop-popup")) {
              const box = popup.getBoundingClientRect();
              if (box.width && (box.left < -1 || box.right > innerWidth + 1)) {
                issue = `Popup outside viewport at x=${box.x}`;
                return;
              }
            }
            frame = requestAnimationFrame(measure);
          }
          measure();
          return () => {
            cancelAnimationFrame(frame);
            return issue;
          };
        });
        await page.mouse.down();
        await page.waitForTimeout(180);
        assert.deepEqual(await field.boundingBox(), before, title);
        await page.mouse.up();
        if (dropdown) {
          const popup = dialog.locator(".drop-popup:visible");
          await popup.waitFor();
          const opened = await popup.boundingBox();
          await page.waitForTimeout(180);
          assert.deepEqual(await popup.boundingBox(), opened, title);
          await page.keyboard.press("Escape");
          await popup.waitFor({ state: "hidden" });
        }
        const issue = await monitor.evaluate((stop) => stop());
        await monitor.dispose();
        assert.equal(
          issue,
          undefined,
          `${title} · ${await field.getAttribute("aria-label")} · ${issue}`,
        );
        assert.deepEqual(await field.boundingBox(), before, title);
        assert.equal(await dialog.getAttribute("aria-label"), title);
      }
    }

    await page.goto(server.resolvedUrls.local[0]);
    await login(page);
    await click("#4821");
    await click("Корректировка");
    await checkFields();
    const wallet = dialog.getByRole("combobox", { name: "Кошелёк" });
    await choose(wallet, "Бонусный");
    assert.equal(await wallet.innerText(), "Бонусный");
    await page.keyboard.press("Escape");
    await click("Сбросить изменения");
    await click("Игроки");
    await click("P-100482");
    for (const action of ["Корректировка", "Выдать бонус"]) {
      await click(action);
      await checkFields();
      await close();
    }
    for (const tab of ["Кошелёк", "Раунды", "Бонусы", "Тикеты", "Аудит"]) {
      await dialog.getByRole("tab", { name: tab, exact: true }).click();
      await checkFields();
    }
    await close();
    await choose(page.locator("header .user"), 2);
    await click("Апрувы");
    await click("301");
    await checkFields();
    await close();
    for (const trigger of [
      page.locator("header .global"),
      page.locator("nav button").filter({ hasText: "Задания демо" }),
    ]) {
      await trigger.click();
      await checkFields();
      await close();
    }
    await page.close();
    console.log(colorScheme, "dialog fields OK");
  }
} finally {
  await browser.close();
  await server.close();
}
