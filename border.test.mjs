import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
import { login } from "./login.test-utils.mjs";

const server = await preview({
  preview: { host: "127.0.0.1", port: 4193, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
const failures = [];
try {
  for (const colorScheme of ["light", "dark"]) {
    const page = await browser.newPage({
      locale: "ru-RU",
      colorScheme,
      reducedMotion: "reduce",
      viewport: { width: 1440, height: 920 },
    });
    page.setDefaultTimeout(4000);
    const first = (s) => page.locator(s).first();
    const measure = async (
      selector,
      property = "borderTop",
      required = true,
    ) => {
      await page.evaluate(() =>
        Promise.allSettled(
          document
            .getAnimations()
            .filter((a) => a instanceof CSSTransition)
            .map((a) => a.finished),
        ),
      );
      const result = await first(selector).evaluate((el, property) => {
        const ctx = document.createElement("canvas").getContext("2d");
        function rgb(...colors) {
          ctx.clearRect(0, 0, 1, 1);
          for (const color of colors) {
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, 1, 1);
          }
          return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
        }
        const layers = [];
        for (
          let parent = el.parentElement;
          parent;
          parent = parent.parentElement
        )
          layers.unshift(getComputedStyle(parent).backgroundColor);
        const style = getComputedStyle(el);
        const textStyle =
          property === "placeholder"
            ? getComputedStyle(el, "::placeholder")
            : property === "text"
              ? style
              : null;
        if (textStyle) layers.push(style.backgroundColor);
        const bg = rgb("white", ...layers);
        const fg = rgb(
          "white",
          ...layers,
          textStyle?.color ?? style[property + "Color"],
        );
        if (textStyle) {
          for (let i = 0; i < 3; i++)
            fg[i] = Math.round(
              bg[i] + (fg[i] - bg[i]) * Number(textStyle.opacity),
            );
        }
        const luminance = (c) =>
          c
            .map((v) => v / 255)
            .map((v) =>
              v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
            )
            .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
        const [lo, hi] = [luminance(bg), luminance(fg)].sort((a, b) => a - b);
        return {
          ratio: (hi + 0.05) / (lo + 0.05),
          width: style[property + "Width"],
          minimum: textStyle ? 4.5 : 3,
          fg,
          bg,
        };
      }, property);
      console.log(
        colorScheme,
        selector,
        property,
        result.ratio.toFixed(3),
        result.fg.join(","),
        result.bg.join(","),
      );
      if (required && (result.ratio < result.minimum || result.width === "0px"))
        failures.push([colorScheme, selector, property, result]);
    };
    await page.goto("http://127.0.0.1:4193");
    assert.equal(await page.locator(".login-main form .login-mark").count(), 0);
    await measure("#login-email");
    await measure("#login-email", "placeholder");
    await measure("#login-password", "placeholder");
    await login(page);
    await measure(".box", "borderTop", false);
    await measure("tbody td", "borderBottom", false);
    await measure(".global");
    await measure(".global > span", "text");
    await measure(".search");
    await measure(".search input", "placeholder");
    await measure(".tools .drop-trigger");
    await first(".tools .drop-trigger").hover();
    await measure(".tools .drop-trigger");
    await measure("tbody [role=checkbox]");
    await first("tbody tr").hover();
    await measure("tbody [role=checkbox]");
    await first(".search input").focus();
    await measure(".search", "outline");
    await first("tbody tr").click();
    await measure("article textarea");
    await measure("article textarea", "placeholder");
    await page.getByRole("button", { name: "Внутренняя заметка" }).click();
    await measure("article textarea.note", "placeholder");
    await measure("aside button");
    await first("aside button").click();
    await first("dialog[open]").waitFor();
    await measure("dialog .drop-trigger");
    await measure("dialog .drop-trigger .placeholder", "text");
    await measure("dialog textarea");
    await measure("dialog textarea", "placeholder");
    await page.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
assert.deepEqual(failures, []);
