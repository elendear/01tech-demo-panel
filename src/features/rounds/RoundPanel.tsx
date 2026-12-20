import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { money } from "@/src/domain/data";
import { type Round, difference, existing } from "@/src/domain/finance";
import { Table } from "@/src/shared/Table";
import { Tag } from "@/src/shared/format";
import { Reconciliation } from "@/src/features/rounds/Reconciliation";
import { useDesk } from "@/src/app/useDeskModel";

export default function RoundPanel({ round: r }: { round: Round }) {
  const tr = useTranslate();
  const {
    data: { requests, rounds },
    navigation: { push, start },
  } = useDesk();
  const { p } = r,
    req = existing(requests, rounds, r.id),
    rollback = r.callbacks.some((x) => x.type === "rollback"),
    stuck = r.anomaly === "Раунд завис" || r.status === "В процессе",
    missing = difference(r) > 0;
  const steps = [
    { label: "Ставка", time: r.time, amount: r.bet, source: "Платформа" },
    {
      label: rollback ? "Возврат" : "Результат",
      time: stuck ? null : r.time,
      amount: r.win,
      source: "Провайдер",
    },
    {
      label: "Выплата",
      time: stuck ? null : r.time,
      amount: r.initialPaid,
      source: "Кошелёк",
    },
    ...requests
      .filter(
        (x) => x.rid === r.id && ["Одобрена", "Применена"].includes(x.status),
      )
      .reverse()
      .map((x) => ({
        label: "Корректировка №" + x.id,
        time: x.appliedAt,
        amount: x.amount,
        source: "Кошелёк",
      })),
  ];
  return (
    <>
      <h2>
        <span className="identifier">{r.id}</span> · {r.game}
      </h2>
      {r.provider} · {p.brand} · {r.time} <Tag value={r.status} />
      <p>
        {p.name}
        {r.anomaly && " · " + tr(r.anomaly)}
      </p>
      <h3>{tr("Сверка")}</h3>
      {<Reconciliation round={r} />}
      {req ? (
        <Button variant="outline" onClick={() => push("Заявка", req)}>
          {tr("Корректировка №")}
          {req.id} · {tr(req.status)}
        </Button>
      ) : (
        <Button
          variant="default"
          className="primary"
          disabled={!missing || p.blocked}
          title={tr(
            p.blocked ? "Самоисключение" : !missing ? "Нет расхождения" : "",
          )}
          onClick={() => start(p, r)}
        >
          {tr("Создать корректировку")}
        </Button>
      )}
      {!req && (!missing || p.blocked) && (
        <p className="muted">
          {tr(
            p.blocked
              ? "Самоисключение запрещает корректировку."
              : "Суммы совпадают. Корректировка не требуется.",
          )}
        </p>
      )}
      <h3>{tr("Хронология")}</h3>
      <Table
        values={steps.map((x) => [x.label, x.time, x.amount, x.source])}
        amountColumn={2}
        heads={["Шаг", "Время", "Сумма", "Источник"]}
        rows={steps.map((x) => [
          x.label,
          x.time ?? "Ожидание",
          money(x.amount, p),
          x.source,
        ])}
      />
      <h3>{tr("Журнал колбэков")}</h3>
      {r.callbacks.map((x) => (
        <Collapsible key={x.type}>
          <CollapsibleTrigger>
            <I.ChevronRight />
            <span>
              {tr(x.type)} · {x.time} · HTTP{" "}
              <span className={x.http === "200" ? "good" : "danger"}>
                {x.http}
              </span>{" "}
              {tr("· Повторов")} {x.retries}
            </span>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <pre>
              {JSON.stringify(
                { type: x.type, round: r.id, amount: x.amount },
                null,
                2,
              )}
            </pre>
          </CollapsibleContent>
        </Collapsible>
      ))}
    </>
  );
}
