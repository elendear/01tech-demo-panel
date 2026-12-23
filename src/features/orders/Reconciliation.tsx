import { useTranslate } from "@/src/shared/language";
import { money } from "@/src/domain/data";
import { type Order, difference } from "@/src/domain/finance";

export function Reconciliation({ order: r }: { order: Order }) {
  const tr = useTranslate();
  return (
    <p className={difference(r) ? "alert" : "note msg"}>
      {tr("По сделке ·")} <code>{tr(money(r.expected, r.p))}</code>
      <br />
      {tr("По счёту ·")} <code>{tr(money(r.paid, r.p))}</code>
      <br />
      {tr("Расхождение")} <code>{tr(money(difference(r), r.p))}</code>
    </p>
  );
}
