import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, ActionMenu } from "@/components/ui/dropdown";
import { Card } from "@/components/ui/card";
import { Kbd } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import {
  staff,
  plans,
  statuses,
  cats,
  priorities,
  exchanges,
  symbols,
  date,
} from "@/src/domain/data";
import { TabLine, Toolbar } from "@/src/shared/motion";
import { canManageTeam } from "@/src/domain/permissions";
import { parseAmount } from "@/src/domain/finance";
import { slaRanges } from "@/src/domain/sla";
import { pages, tabs } from "@/src/app/navigation";
import { useDesk } from "@/src/app/useDeskModel";
import TicketTable from "@/src/features/tickets/TicketTable";

import { Portfolios } from "@/src/features/clients/Portfolios";
import ClientsTable from "@/src/features/clients/ClientsTable";
import OrdersTable from "@/src/features/orders/OrdersTable";
import ApprovalsTable from "@/src/features/approvals/ApprovalsTable";
import AuditTable from "@/src/features/audit/AuditTable";
export default function ListPage() {
  const tr = useTranslate();
  const {
    navigation: { page },
    queueState: {
      visibleChecked,
      extra,
      f,
      filter,
      tab,
      setTab,
      clear,
      groups,
      queue,
      setExtra,
    },
    data: { tickets, people, orders, requests, logs },
    display: { updated, setLoading, setUpdated, loading },
    session: { role },
    activity: { change },
  } = useDesk();
  const Listing =
    [TicketTable, ClientsTable, OrdersTable, ApprovalsTable, Portfolios][
      page
    ] ?? AuditTable;
  const pick = (k, options, label = "Все статусы") => (
    <Select
      key={k}
      name={k}
      searchable={[
        "Тикер",
        "Исполнитель",
        "Сотрудник",
        "Инициатор",
        "Действие",
      ].includes(k)}
      label={label}
      options={options}
      value={f[k]}
      on={(v) => filter(k, v)}
    />
  );
  const selected = visibleChecked.filter((t) => !t.p.blocked);
  const excluded = visibleChecked.length - selected.length;
  const hiddenFilters =
    page === 0 && !extra
      ? ["Исполнитель", "Тариф", "SLA"].filter((key) => f[key])
      : [];
  const invalidBounds =
    page === 3
      ? ["min", "max"].filter(
          (key) => f[key] && !Number.isFinite(parseAmount(f[key])),
        )
      : [];
  const reversed =
    page === 3 && !!f.min && !!f.max && parseAmount(f.min) > parseAmount(f.max);
  if (reversed) invalidBounds.push("min", "max");
  return (
    <main
      key={page}
      className={
        ["tickets", "clients", "orders", "approvals", "portfolios", "audit"][
          page
        ]
      }
    >
      <div className="row title">
        <h1 id="main-content" tabIndex={-1}>
          {tr(pages[page])}
        </h1>
        <span className="total">
          {
            [
              tickets.length,
              people.length,
              orders.length,
              requests.length,
              people.length,
              logs.length,
            ][page]
          }
        </span>
        <div className="end row muted">
          <span>
            {tr("Обновлено в")} {updated}
          </span>
          <Button
            variant="ghost"
            className="flat"
            aria-label={tr("Обновить")}
            onClick={() => {
              setLoading(true);
              setTimeout(() => {
                setUpdated(date().slice(-5));
                setLoading(false);
              }, 400);
            }}
          >
            <I.RefreshCw className={loading ? "spinning" : ""} />
          </Button>
        </div>
      </div>
      {!page && (
        <div className="tabs">
          <TabLine active={tab} />
          {tabs.map((x, i) => (
            <Button
              variant="outline"
              key={x}
              className={tab === i ? "active" : ""}
              aria-pressed={tab === i}
              onClick={() => {
                setTab(i);
                clear();
              }}
            >
              {tr(x)}
              <span>{groups[i].length}</span>
            </Button>
          ))}
        </div>
      )}
      <Card className="box">
        <div className="row tools">
          <label className="search">
            <I.Search />
            <Input
              name="list-search"
              autoComplete="off"
              spellCheck={false}
              placeholder={
                tr(
                  [
                    "Поиск по тикетам",
                    "Имя, ID, email или телефон",
                    "ID, тикер, клиент",
                    "Заявка, тикет или клиент",
                    "Клиент, счёт или тикер",
                    "Детали или тикет",
                  ][page],
                ) + "…"
              }
              aria-label={tr("Поиск ·") + " " + tr(pages[page])}
              value={f.q || ""}
              onChange={(e) => filter("q", e.target.value)}
            />
          </label>
          {!page ? (
            <>
              {pick("Статус", statuses)}
              {pick("Приоритет", priorities, "Все приоритеты")}
              {pick("Категория", cats, "Все категории")}
              <Button
                variant="secondary"
                className="end filter-toggle"
                aria-expanded={extra}
                onClick={() => setExtra(!extra)}
              >
                {tr("Фильтры")} <I.ChevronDown />
              </Button>
            </>
          ) : page === 1 ? (
            <>
              {pick("KYC", ["Пройден", "На проверке"], "Все статусы KYC")}
              {pick("Тариф", plans, "Все тарифы")}
            </>
          ) : page === 2 ? (
            <>
              {pick("Биржа", exchanges, "Все биржи")}
              {pick("Тикер", symbols, "Все тикеры")}
              {pick("Статус", ["Исполнен", "Открыт", "Отменён"])}
              {pick(
                "Сверка",
                ["Расхождение", "Совпадает", "Нет сделки"],
                "Все результаты сверки",
              )}
            </>
          ) : page === 4 ? (
            <>
              {pick("Тикер", symbols, "Все тикеры")}
              {pick("Тариф", plans, "Все тарифы")}
            </>
          ) : page === 3 ? (
            <>
              {pick("Статус", [
                "Ожидает",
                "Требует Head",
                "Одобрена",
                "Отклонена",
                "Применена",
              ])}
              {pick("Инициатор", staff, "Все инициаторы")}
              {["min", "max"].map((k, i) => (
                <Input
                  key={k}
                  name={k}
                  autoComplete="off"
                  inputMode="decimal"
                  className="amount-filter"
                  aria-invalid={invalidBounds.includes(k)}
                  aria-describedby={
                    invalidBounds.includes(k) ? "amount-error" : undefined
                  }
                  aria-label={tr(i ? "Сумма до" : "Сумма от")}
                  placeholder={tr(i ? "Сумма до" : "Сумма от") + "…"}
                  value={f[k] || ""}
                  onChange={(e) => filter(k, e.target.value)}
                />
              ))}
            </>
          ) : (
            <>
              {pick(
                "Сотрудник",
                canManageTeam(role) ? staff : [staff[role]],
                "Все сотрудники",
              )}
              {pick(
                "Действие",
                [...new Set(logs.map((a) => a.action))],
                "Все действия",
              )}
            </>
          )}
          {Object.values(f).some(Boolean) && (
            <Button variant="outline" onClick={() => clear(true)}>
              {tr("Сбросить фильтры")}
            </Button>
          )}
        </div>
        {!!invalidBounds.length && (
          <p
            id="amount-error"
            role="alert"
            className="field-error filter-error"
          >
            {tr(
              reversed
                ? "Минимальная сумма больше максимальной. Измените одну из границ."
                : "Проверьте сумму. Пример формата — 1 000,00.",
            )}
          </p>
        )}
        <Toolbar open={extra || hiddenFilters.length > 0}>
          {hiddenFilters.length ? (
            <div className="row applied-filters">
              {hiddenFilters.map((key) => {
                const label =
                  (key === "Тариф" ? "" : tr(key) + " · ") + tr(f[key]);
                return (
                  <Button
                    key={key}
                    variant="secondary"
                    aria-label={tr("Убрать фильтр") + " · " + label}
                    onClick={() => filter(key, "")}
                  >
                    {label} <I.X aria-hidden />
                  </Button>
                );
              })}
            </div>
          ) : (
            <div className="row tools">
              {pick(
                "Исполнитель",
                [...staff, "Не назначен"],
                "Все исполнители",
              )}
              {pick("Тариф", plans, "Все тарифы")}
              {pick("SLA", slaRanges, "Все сроки SLA")}
            </div>
          )}
        </Toolbar>
        <Toolbar open={!!visibleChecked.length}>
          <div className="row tools">
            {tr("Выбрано")} {visibleChecked.length}
            {excluded > 0 && (
              <span className="muted" role="status">
                {tr("Пропущено из-за блокировки —")} {excluded}
              </span>
            )}
            {!!selected.length && (
              <>
                <Button
                  variant="outline"
                  onClick={() => change(selected, staff[role], true, true)}
                >
                  {tr("Назначить на себя")}
                </Button>
                <ActionMenu
                  label="Сменить статус"
                  positiveOption="Решён"
                  options={statuses}
                  on={(v) => v && change(selected, v)}
                />
                {canManageTeam(role) && (
                  <ActionMenu
                    label="Назначить"
                    options={staff}
                    on={(v) => v && change(selected, v, true, true)}
                  />
                )}
              </>
            )}
          </div>
        </Toolbar>
        {loading ? (
          <Skeleton
            className="skeleton"
            role="status"
            aria-label={tr("Загрузка данных…")}
          />
        ) : (
          <Listing />
        )}
        {!page && (
          <footer className="row">
            {tr("Показано")} {queue.length} {tr("из")} {groups[tab].length}
            <span className="end row">
              <Kbd>J</Kbd>
              <Kbd>K</Kbd> {tr("Навигация")}
              <Kbd>Enter</Kbd> {tr("Открыть тикет")}
            </span>
          </footer>
        )}
      </Card>
    </main>
  );
}
