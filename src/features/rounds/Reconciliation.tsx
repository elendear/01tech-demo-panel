import { useTranslate } from "@/src/shared/language";
import { money } from "@/src/domain/data";
import { type Round, difference } from "@/src/domain/finance";

export function Reconciliation({ round: r }: { round: Round }) {
  const tr = useTranslate();
  return (
    <p className={difference(r) ? "alert" : "note msg"}>
      {tr("Провайдер ·")} <code>{money(r.win, r.p)}</code>　{tr("Кошелёк ·")}{" "}
      <code>{money(r.paid, r.p)}</code>
      <br />
      {tr("Расхождение")} <code>{money(difference(r), r.p)}</code>
    </p>
  );
}
