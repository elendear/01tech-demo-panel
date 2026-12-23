import { recordHref } from "@/src/app/routes";
import { useDesk } from "@/src/app/useDeskModel";
import { money, type Client } from "@/src/domain/data";
import { portfolioValue, positions } from "@/src/domain/portfolio";
import { match, clientText } from "@/src/domain/search";
import { useTranslate } from "@/src/shared/language";
import { Table } from "@/src/shared/Table";
import { ClientIdentity } from "./ClientIdentity";

function result(n: number, p: Client, tr: ReturnType<typeof useTranslate>) {
  return (
    <code className={n < 0 ? "danger" : "good"}>
      {n > 0 ? "+" : ""}
      {tr(money(n, p))}
    </code>
  );
}

export function Positions({ client: p }: { client: Client }) {
  const tr = useTranslate(),
    list = positions(p);
  return (
    <>
      <h2>
        {tr("Портфель")} · {tr(money(portfolioValue(p), p))}
      </h2>
      <p>
        {tr("Свободные средства")} · {tr(money(p.cash, p))}
      </p>
      <Table
        heads={["Тикер", "Кол-во", "Средняя", "Цена", "Стоимость", "P&L"]}
        amountColumn={[1, 2, 3, 4, 5]}
        values={list.map((x) => [
          x.symbol,
          x.quantity,
          x.average,
          x.price,
          x.value,
          x.pnl,
        ])}
        rows={list.map((x) => [
          x.symbol,
          x.quantity,
          money(x.average, p),
          money(x.price, p),
          money(x.value, p),
          result(x.pnl, p, tr),
        ])}
      />
      <p className="muted">
        {tr(
          "В портфель входят бумаги и свободные средства. P&L показывает нереализованный результат по открытым позициям. Цены учебные.",
        )}
      </p>
    </>
  );
}

export function Portfolios() {
  const tr = useTranslate();
  const {
    data: { people },
    queueState: { f, ok },
    navigation: { push },
  } = useDesk();
  const list = people
    .map((p) => {
      const holdings = positions(p);
      const symbols = holdings.map((x) => x.symbol);
      const value = portfolioValue(p);
      const pnl = holdings.reduce((sum, x) => sum + x.pnl, 0);
      return { p, symbols, value, pnl };
    })
    .filter(
      ({ p, symbols }) =>
        match(clientText(p) + " " + symbols.join(" "), f.q, p.phone) &&
        ok("Тариф", p.plan) &&
        symbols.some((s) => ok("Тикер", s)),
    );
  return (
    <Table
      widths={[18, 12, 26, 14, 16, 14]}
      amountColumn={[3, 4, 5]}
      heads={["Клиент", "Счёт", "Позиции", "Доступно", "Портфель", "P&L"]}
      values={list.map(({ p, symbols, value, pnl }) => [
        p.name,
        p.account,
        symbols.join(" "),
        p.cash,
        value,
        pnl,
      ])}
      rows={list.map(({ p, symbols, value, pnl }) => [
        <ClientIdentity client={p} />,
        p.account,
        symbols.join(" · "),
        money(p.cash, p),
        money(value, p),
        result(pnl, p, tr),
      ])}
      href={(i) => recordHref(4, "client", list[i].p.id) + "&clientTab=3"}
      open={(i) => push("Клиент", list[i].p, 3)}
    />
  );
}
