import { recordHref } from "@/src/app/routes";
import { Positions } from "./Portfolios";
import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { Tabs } from "@base-ui/react/tabs";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/dropdown";
import { staff, statuses, money, Client } from "@/src/domain/data";
import { amount } from "@/src/domain/finance";
import { Table } from "@/src/shared/Table";
import { referenceText, Tag } from "@/src/shared/format";
import { sections } from "@/src/app/navigation";
import { ClientSummary } from "@/src/features/clients/ClientSummary";
import { useDesk } from "@/src/app/useDeskModel";

const clientTabs = [
  "Обзор",
  "Счёт",
  "Ордера",
  "Позиции",
  "Лимиты",
  "Тикеты",
  "Заметки",
  "Аудит",
];
export default function ClientCard({
  client: p,
  tab: n,
}: {
  client: Client;
  tab: number;
}) {
  const tr = useTranslate();
  const {
    data: { db, orders, tickets, logs },
    profile: { period, status, setPeriod, setStatus },
    navigation: { setStack, stack, openAudit, visit, push },
    actions: { run },
  } = useDesk();
  const ts = tickets.filter((x) => x.p === p),
    data: any[] = [
      [],
      db.tx.filter((x) => x.p === p),
      orders.filter((x) => x.p === p),
      [],
      [],
      ts,
      [],
      logs.filter((x) => x.t.p === p),
    ][n];
  const showAmount = n === 1 || (n === 7 && data.some((x) => x.operation));
  const get = (x) => (n === 5 ? statuses[x.s] : x.status || x.action);
  const list = data.filter((x) => {
    const [d, m, y, h, min] = (x.time || x.updated).split(/[. :]/).map(Number);
    return (
      (!period ||
        Date.now() - Number(new Date(y, m - 1, d, h, min)) <
          Number(period) * 86400000) &&
      (!status || get(x) === status)
    );
  });
  return (
    <Tabs.Root
      value={n}
      onValueChange={(i) => {
        setPeriod("");
        setStatus("");
        setStack(
          stack.map((x) => (x.item === p ? { ...x, tab: Number(i) } : x)),
        );
      }}
    >
      <Tabs.List
        className="client-tabs"
        aria-label={tr("Разделы карточки клиента")}
        activateOnFocus
      >
        {clientTabs.map((label, i) => (
          <Tabs.Tab
            className="flat"
            key={label}
            value={i}
            title={tr(sections[i])}
          >
            {tr(label)}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      <Tabs.Panel key={n} value={n}>
        {!n ? (
          <>
            {<ClientSummary client={p} />}
            <p>
              {p.email} · {p.phone}
            </p>
          </>
        ) : n === 3 ? (
          <Positions client={p} />
        ) : n === 4 ? (
          <p className={p.blocked ? "alert" : ""}>
            {tr(
              p.blocked
                ? "Операции приостановлены до проверки документов"
                : "Блокировок нет · Лимит пополнения € 2 000 / месяц",
            )}
          </p>
        ) : n === 6 ? (
          p.notes.map((x, i, notes) => (
            <div key={i} className="note msg client-note">
              <span>{referenceText(tr(x.text))}</span>
              <Button
                variant="ghost"
                className="flat"
                aria-label={tr("Закрепить заметку")}
                aria-pressed={x.pinned}
                title={tr(x.pinned ? "Открепить заметку" : "Закрепить заметку")}
                onClick={() =>
                  run(
                    () => {
                      // A reply in another tab can prepend notes during the delay.
                      const note = p.notes[p.notes.length - notes.length + i];
                      if (note?.text === x.text) note.pinned = !x.pinned;
                    },
                    x.pinned ? "Заметка откреплена" : "Заметка закреплена",
                  )
                }
              >
                {x.pinned ? <I.PinOff /> : <I.Pin />}
              </Button>
            </div>
          ))
        ) : (
          <>
            <div className="row history-filters">
              <Select
                name="Период"
                label="Всё время"
                value={period}
                on={setPeriod}
                options={["1", "7"]}
                labels={{ "1": "За сутки", "7": "За неделю" }}
              />
              <Select
                label={n === 7 ? "Все действия" : "Все статусы"}
                value={status}
                options={[...new Set(data.map(get))]}
                on={setStatus}
              />
            </div>
            <Table
              linkColumn={1}
              href={
                n === 7
                  ? undefined
                  : (i) =>
                      n === 5
                        ? recordHref(0, "ticket", list[i].id)
                        : recordHref(1, "client", p.id) +
                          "&clientTab=" +
                          n +
                          "&" +
                          (n === 1 ? "transaction" : "order") +
                          "=" +
                          encodeURIComponent(list[i].id)
              }
              amountColumn={showAmount ? 3 : -1}
              widths={showAmount ? [18, 19, 20, 20, 23] : [18, 22, 35, 25]}
              heads={[
                "Время",
                "Объект",
                "Детали",
                ...(showAmount ? ["Сумма"] : []),
                n === 7 ? "Действие" : "Статус",
              ]}
              key={n}
              values={list.map((x) => [
                x.time || x.updated,
                n === 7 ? staff[x.actor] : x.id,
                n === 7
                  ? x.detail
                  : n === 5
                    ? x.title
                    : n === 2
                      ? x.symbol
                      : x.type,
                ...(showAmount
                  ? [n === 1 ? x.sum : (x.operation?.amount ?? null)]
                  : []),
                get(x),
              ])}
              rows={list.map((x) => [
                x.time || x.updated,
                n === 7 ? staff[x.actor] : x.id,
                <div className="detail">
                  {n === 7
                    ? referenceText(tr(x.detail))
                    : n === 5
                      ? tr(x.title)
                      : n === 2
                        ? x.symbol +
                          " · " +
                          tr(x.side) +
                          " × " +
                          x.quantity +
                          " " +
                          tr(x.anomaly)
                        : tr(x.type) + (x.orderId ? " · " + x.orderId : "")}
                </div>,
                ...(showAmount
                  ? [
                      n === 1
                        ? money(x.sum, p)
                        : x.operation
                          ? amount(x.operation)
                          : "—",
                    ]
                  : []),
                n === 7 ? get(x) : <Tag value={get(x)} />,
              ])}
              open={(i) =>
                n === 7
                  ? openAudit(list[i])
                  : n === 5
                    ? visit(list[i])
                    : push(n === 1 ? "Транзакция" : "Ордер", list[i])
              }
            />
          </>
        )}
      </Tabs.Panel>
    </Tabs.Root>
  );
}
