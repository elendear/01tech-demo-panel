import { recordHref } from "@/src/app/routes";
import { useTranslate } from "@/src/shared/language";
import { money } from "@/src/domain/data";
import { difference } from "@/src/domain/finance";
import { match } from "@/src/domain/search";
import { Table } from "@/src/shared/Table";
import { Tag } from "@/src/shared/format";
import { ClientIdentity } from "@/src/features/clients/ClientIdentity";
import { useDesk } from "@/src/app/useDeskModel";

export default function OrdersTable() {
  const tr = useTranslate();
  const {
    data: { orders },
    queueState: { f, ok, orderPage, setOrderPage },
    navigation: { push },
  } = useDesk();
  const list = orders.filter(
    (r) =>
      match(
        [
          r.id,
          r.p.name,
          r.p.id,
          r.p.account,
          r.symbol,
          r.exchange,
          tr(r.side),
        ].join(" "),
        f.q,
      ) &&
      ok("Биржа", r.exchange) &&
      ok("Тикер", r.symbol) &&
      ok("Статус", r.status) &&
      ok(
        "Сверка",
        r.status !== "Исполнен"
          ? "Нет сделки"
          : difference(r)
            ? "Расхождение"
            : "Совпадает",
      ),
  );
  return (
    <Table
      amountColumn={8}
      heads={[
        "Ордер",
        "Клиент",
        "Сторона",
        "Тикер",
        "Биржа",
        "Время",
        "Статус",
        "Аномалия",
        "Разница",
      ]}
      values={list.map((r) => [
        r.id,
        r.p.name,
        r.side,
        r.symbol,
        r.exchange,
        r.time,
        r.status,
        r.anomaly,
        r.status === "Исполнен" ? difference(r) : null,
      ])}
      pagination={{ page: orderPage, onPage: setOrderPage }}
      rows={list}
      renderRow={(r: (typeof list)[number]) => [
        r.id,
        <ClientIdentity client={r.p} />,
        r.side,
        <b>
          {r.symbol} × {r.quantity}
        </b>,
        r.exchange,
        r.time,
        <Tag value={r.status} />,
        <strong className="danger">{tr(r.anomaly)}</strong>,
        r.status === "Исполнен" ? money(difference(r), r.p) : "—",
      ]}
      href={(i) => recordHref(2, "order", list[i].id)}
      open={(i) => push("Ордер", list[i])}
    />
  );
}
