export async function choose(trigger, text) {
  await trigger.click();
  const items = trigger
    .page()
    .locator(".drop-popup:visible:not([data-ending-style]) .drop-item");
  await (
    typeof text === "number"
      ? items.nth(text)
      : trigger
          .page()
          .locator(".drop-popup:visible:not([data-ending-style])")
          .getByText(text, { exact: true })
  ).click();
}
