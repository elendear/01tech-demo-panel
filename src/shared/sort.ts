export type Cell = string | number | null;
const collator = new Intl.Collator("ru", {
  numeric: true,
  sensitivity: "base",
});
function keyDate(date: string) {
  return date.replace(/^(\d{2})\.(\d{2})\.(\d{4})/, "$3-$2-$1");
}
export function compare(a: Cell, b: Cell, direction: number) {
  if (a == null || a === "") return b == null || b === "" ? 0 : 1;
  if (b == null || b === "") return -1;
  return (
    direction *
    (typeof a === "number" && typeof b === "number"
      ? a - b
      : collator.compare(keyDate(String(a)), keyDate(String(b))))
  );
}
