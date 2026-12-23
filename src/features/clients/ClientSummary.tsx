import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { portfolioValue } from "@/src/domain/portfolio";
import { money, Client } from "@/src/domain/data";
import { Amount } from "@/src/shared/motion";
import { useDesk } from "@/src/app/useDeskModel";

export function ClientSummary({ client: p }: { client: Client }) {
  const tr = useTranslate();
  const {
    data: { tickets },
    navigation: { start },
  } = useDesk();
  return (
    <>
      <div className="client-meta">
        <div>
          <span>{tr(p.country)}</span>
          <span>
            {p.account} · {p.plan}
          </span>
        </div>
        <div>
          <span className={p.blocked ? "danger" : "good"}>
            {p.blocked ? <I.LockKeyhole /> : <I.Check />}
            {tr(p.blocked ? "Заблокирован" : "Активен")}
          </span>
          <span className={p.kyc === "Пройден" ? "good" : "warn"}>
            {p.kyc === "Пройден" ? <I.Check /> : <I.Clock3 />}
            KYC {tr(p.kyc).toLowerCase()}
          </span>
        </div>
      </div>
      <div className="balance">
        <span>
          {tr("Доступно")}
          <Amount value={tr(money(p.cash, p))} />
        </span>
        <span>
          {tr("Портфель")}
          <Amount value={tr(money(portfolioValue(p), p))} />
        </span>
      </div>
      {p.blocked && (
        <Alert variant="destructive" className="alert">
          {tr(
            "Счёт заблокирован до проверки документов. Финансовые операции запрещены.",
          )}
        </Alert>
      )}
      {tickets.some((t) => t.p === p) ? (
        <div className="row">
          <Button
            variant="outline"
            title={tr(p.blocked ? "Блокировка" : "")}
            disabled={p.blocked}
            onClick={() => start(p)}
          >
            {tr("Корректировка")}
          </Button>
        </div>
      ) : (
        <p className="muted">{tr("Для корректировки нужен тикет клиента.")}</p>
      )}
    </>
  );
}
