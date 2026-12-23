import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { money } from "@/src/domain/data";
import { type Order, difference, existing } from "@/src/domain/finance";
import { Table } from "@/src/shared/Table";
import { Tag } from "@/src/shared/format";
import { Reconciliation } from "@/src/features/orders/Reconciliation";
import { useDesk } from "@/src/app/useDeskModel";

const eventNames: Record<string, string> = {
  submitted: "Ордер отправлен",
  filled: "Исполнение",
  settlement: "Расчёты",
  cancelled: "Отмена",
};

export default function OrderPanel({ order: r }: { order: Order }) {
  const tr = useTranslate();
  const {
    data: { requests, orders },
    navigation: { push, start },
  } = useDesk();
  const { p } = r,
    req = existing(requests, orders, r.id),
    cancelled = r.status === "Отменён",
    stuck = r.status === "Открыт",
    missing = difference(r) > 0;
  const steps = [
    { label: r.side, time: r.time, amount: r.gross, source: "Платформа" },
    ...(!stuck
      ? [
          {
            label: cancelled ? "Отмена" : "Исполнение",
            time: r.time,
            amount: r.expected,
            source: "Биржа",
          },
        ]
      : []),
    ...(!stuck && !cancelled
      ? [
          {
            label: "По счёту",
            time: r.time,
            amount: r.initialPaid,
            source: "Счёт",
          },
        ]
      : []),
    ...requests
      .filter(
        (x) =>
          x.orderId === r.id && ["Одобрена", "Применена"].includes(x.status),
      )
      .reverse()
      .map((x) => ({
        label: "Корректировка №" + x.id,
        time: x.appliedAt,
        amount: x.amount,
        source: "Счёт",
      })),
  ];
  return (
    <>
      <h2>
        <span className="identifier">{r.id}</span> · {r.symbol}
      </h2>
      {r.exchange} · {p.account} · {tr(r.time)} <Tag value={r.status} />
      <p>
        {p.name} · {tr(r.side)} · {r.quantity} × {tr(money(r.price, p))}
        {r.anomaly && " · " + tr(r.anomaly)}
      </p>
      <h3>{tr("Сверка")}</h3>
      {stuck || cancelled ? (
        <p>{tr("Сделки нет. Расчёты не проводились.")}</p>
      ) : (
        <Reconciliation order={r} />
      )}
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
            p.blocked ? "Блокировка" : !missing ? "Нет расхождения" : "",
          )}
          onClick={() => start(p, r)}
        >
          {tr("Создать корректировку")}
        </Button>
      )}
      {!req && !stuck && !cancelled && (!missing || p.blocked) && (
        <p className="muted">
          {tr(
            p.blocked
              ? "Счёт заблокирован. Корректировки недоступны."
              : "Суммы совпадают. Корректировка не требуется.",
          )}
        </p>
      )}
      <h3>{tr("Хронология")}</h3>
      <Table
        values={steps.map((x) => [x.label, x.time, x.amount, x.source])}
        amountColumn={2}
        heads={["Шаг", "Время", "Сумма", "Источник"]}
        rows={steps.map((x) => [x.label, x.time, money(x.amount, p), x.source])}
      />
      <h3>{tr("События ордера")}</h3>
      {r.callbacks.map((x) => (
        <Collapsible key={x.type}>
          <CollapsibleTrigger>
            <I.ChevronRight />
            <span>
              {tr(eventNames[x.type])} · {tr(x.time)} · HTTP{" "}
              <span className={x.http === "200" ? "good" : "danger"}>
                {x.http}
              </span>{" "}
              {tr("· Повторов")} {x.retries}
            </span>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <pre>
              {JSON.stringify(
                {
                  type: x.type,
                  order: r.id,
                  symbol: r.symbol,
                  quantity: r.quantity,
                  price: r.price,
                  amount: x.amount,
                },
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
