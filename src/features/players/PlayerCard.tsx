import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { Tabs } from "@base-ui/react/tabs";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/dropdown";
import { staff, statuses, money, Player } from "@/src/domain/data";
import { amount } from "@/src/domain/finance";
import { Table } from "@/src/shared/Table";
import { referenceText, Tag } from "@/src/shared/format";
import { sections } from "@/src/app/navigation";
import { PlayerSummary } from "@/src/features/players/PlayerSummary";
import { useDesk } from "@/src/app/useDeskModel";

const playerTabs = [
  "Обзор",
  "Кошелёк",
  "Раунды",
  "Бонусы",
  "Лимиты",
  "Тикеты",
  "Заметки",
  "Аудит",
];
export default function PlayerCard({
  player: p,
  tab: n,
}: {
  player: Player;
  tab: number;
}) {
  const tr = useTranslate();
  const {
    data: { db, rounds, tickets, requests, logs },
    profile: { period, status, setPeriod, setStatus },
    navigation: { setStack, stack, openAudit, visit, push },
    actions: { run },
  } = useDesk();
  const ts = tickets.filter((x) => x.p === p),
    data: any[] = [
      [],
      db.tx.filter((x) => x.p === p),
      rounds.filter((x) => x.p === p),
      requests.filter((x) => x.t.p === p && x.wallet === "bonus"),
      [],
      ts,
      [],
      logs.filter((x) => x.t.p === p),
    ][n];
  const showAmount =
    n === 1 || n === 3 || (n === 7 && data.some((x) => x.operation));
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
        className="player-tabs"
        aria-label={tr("Разделы карточки игрока")}
        activateOnFocus
      >
        {playerTabs.map((label, i) => (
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
            {<PlayerSummary player={p} />}
            <p>
              {p.email} · {p.phone}
            </p>
          </>
        ) : n === 4 ? (
          <p className={p.blocked ? "alert" : ""}>
            {tr(
              p.blocked
                ? "Самоисключение до 30.06.2027 · Аккаунт заблокирован"
                : "Блокировок нет · Лимит депозита € 2 000 / месяц",
            )}
          </p>
        ) : n === 6 ? (
          p.notes.map((x, i) => (
            <div key={i} className="note msg player-note">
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
                      x.pinned = !x.pinned;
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
                      ? x.game
                      : x.type,
                ...(showAmount
                  ? [
                      n === 1
                        ? x.sum
                        : n === 3
                          ? x.amount
                          : (x.operation?.amount ?? null),
                    ]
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
                        ? x.game + " " + tr(x.anomaly)
                        : n === 1
                          ? tr(x.type)
                          : tr(x.type) + " " + tr(x.terms)}
                </div>,
                ...(showAmount
                  ? [
                      n === 1
                        ? money(x.sum, p)
                        : n === 3
                          ? amount(x)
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
                    : push(
                        n === 1 ? "Транзакция" : n === 2 ? "Раунд" : "Заявка",
                        list[i],
                      )
              }
            />
          </>
        )}
      </Tabs.Panel>
    </Tabs.Root>
  );
}
