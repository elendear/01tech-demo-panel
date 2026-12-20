import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { money, Player } from "@/src/domain/data";
import { Amount } from "@/src/shared/motion";
import { type DeskModel, useDesk } from "@/src/app/useDeskModel";

function actions(
  p: Player,
  start: DeskModel["navigation"]["start"],
  tr: (s: string) => string,
) {
  return (
    <>
      <div className="row">
        <Button
          variant="outline"
          title={tr(p.blocked ? "Самоисключение" : "")}
          disabled={p.blocked}
          onClick={() => start(p)}
        >
          {tr("Корректировка")}
        </Button>
        <Button
          variant="outline"
          className="positive"
          title={tr(p.blocked ? "Самоисключение" : "")}
          disabled={p.blocked}
          onClick={() => start(p, undefined, true)}
        >
          {tr("Выдать бонус")}
        </Button>
      </div>
    </>
  );
}
export function PlayerSummary({ player: p }: { player: Player }) {
  const tr = useTranslate();
  const {
    data: { tickets },
    navigation: { start },
  } = useDesk();
  return (
    <>
      <div className="player-meta">
        <div>
          <span>{tr(p.country)}</span>
          {p.vip && (
            <span className="player-vip">
              <I.Crown className="gold" fill="currentColor" />
              {p.vip}
            </span>
          )}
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
          {tr("Реальный")}
          <Amount value={money(p.cash, p)} />
        </span>
        <span>
          {tr("Бонусный")}
          <Amount value={money(p.bonus, p)} />
        </span>
      </div>
      {p.blocked && (
        <Alert variant="destructive" className="alert">
          {tr("Самоисключение до 30.06.2027. Финансовые операции запрещены.")}
        </Alert>
      )}
      {tickets.some((t) => t.p === p) ? (
        actions(p, start, tr)
      ) : (
        <p className="muted">
          {tr(
            "У игрока нет тикетов. Для корректировки или бонуса нужен тикет.",
          )}
        </p>
      )}
    </>
  );
}
