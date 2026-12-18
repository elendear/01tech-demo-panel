import React, { useState as state, useEffect, useRef, ReactNode } from "react";
import { createRoot } from "react-dom/client";
import * as I from "lucide-react";
import {
  seed,
  staff,
  roles,
  brands,
  statuses,
  cats,
  priorities,
  providers,
  games,
  date,
  templates,
  Ticket,
  Player,
  Request,
  Data,
} from "./data";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import "./motion.css";
import { TabLine, Toolbar, ThemeButton, Amount } from "./motion";
const pages = [
    "Очередь тикетов",
    "Игроки",
    "Раунды и ставки",
    "Апрувы",
    "VIP-портфель",
    "Аудит",
  ],
  icons = [I.Inbox, I.Users, I.Dices, I.BadgeCheck, I.Crown, I.History],
  tabs = ["Все", "Мои", "Неназначенные", "Эскалации"],
  sections = [
    "Обзор",
    "Кошелёк и транзакции",
    "Игровая история",
    "Бонусы",
    "Лимиты и ответственная игра",
    "Тикеты",
    "Заметки",
    "Аудит",
  ];
const money = (n: number, p: Player) =>
  n.toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) +
  " " +
  p.unit;
const match = (v: string, q = "") =>
  v.toLowerCase().includes(q.trim().toLowerCase());
function Select({
  options,
  value,
  on,
  label = "",
  name = "",
  disabled = false,
}) {
  return (
    <select
      aria-label={name || label || value}
      disabled={disabled}
      value={value || ""}
      onChange={(e) => on(e.target.value)}
    >
      {label && <option value="">{label}</option>}
      {options.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
function Avatar({ name }) {
  return (
    <span aria-hidden className={"avatar a" + (name.charCodeAt(0) % 5)}>
      {name
        .split(" ")
        .map((x) => x[0])
        .join("")}
    </span>
  );
}
function Tag({ value }) {
  return (
    <span
      className={
        "tag " +
        (["Эскалация", "Отклонена", "Не закрыт", "Требует Head"].includes(value)
          ? "red"
          : [
                "Решён",
                "Одобрена",
                "Завершён",
                "Применена",
                "Выполнена",
                "Пройден",
              ].includes(value)
            ? "green"
            : ["В работе", "В процессе"].includes(value)
              ? "orange"
              : value === "Новый"
                ? "blue"
                : "purple")
      }
    >
      {value}
    </span>
  );
}

type Sort = { column: number; direction: 1 | -1 };
type Cell = string | number | null;
const collator = new Intl.Collator("ru", {
  numeric: true,
  sensitivity: "base",
});
function keyDate(date: string) {
  return date.replace(/^(\d{2})\.(\d{2})\.(\d{4})/, "$3-$2-$1");
}
function compare(a: Cell, b: Cell, direction: number) {
  if (a == null || a === "") return b == null || b === "" ? 0 : 1;
  if (b == null || b === "") return -1;
  return (
    direction *
    (typeof a === "number" && typeof b === "number"
      ? a - b
      : collator.compare(keyDate(String(a)), keyDate(String(b))))
  );
}
function Table({
  values = undefined as Cell[][] | undefined,
  controlled = undefined as Sort | undefined,
  onSort = undefined as ((s: Sort) => void) | undefined,
  heads,
  rows,
  open = null as null | ((i: number) => void),
  cursor = -1,
}) {
  const [local, setLocal] = state<Sort>({ column: -1, direction: 1 });
  const { column, direction } = controlled ?? local;
  const indices = rows.map((_, i) => i);
  if (!controlled && column >= 0)
    indices.sort((a, b) =>
      compare(
        (values ?? rows)[a][column],
        (values ?? rows)[b][column],
        direction,
      ),
    );

  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {heads.map((h, i) => (
              <th
                key={i}
                scope="col"
                aria-sort={
                  column === i
                    ? direction === 1
                      ? "ascending"
                      : "descending"
                    : undefined
                }
              >
                {typeof h === "string" ? (
                  <button
                    className="sort flat"
                    title={"Сортировать по " + h}
                    onClick={(e) => {
                      (onSort ?? setLocal)({
                        column: i,
                        direction: i === column && direction === 1 ? -1 : 1,
                      });
                      e.currentTarget.closest(".scroll")!.scrollTop = 0;
                    }}
                  >
                    {h}
                    {i === column ? (
                      direction === 1 ? (
                        <I.ArrowUp />
                      ) : (
                        <I.ArrowDown />
                      )
                    ) : (
                      <I.ArrowUpDown />
                    )}
                  </button>
                ) : (
                  h
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {indices.map((i) => {
            const r = rows[i];
            return (
              <tr
                data-selected={Boolean(r[0]?.props?.checked)}
                key={i}
                tabIndex={open ? 0 : undefined}
                className={cursor === i ? "cursor" : ""}
                onKeyDown={(e) => {
                  if (
                    (e.key === "Enter" || e.key === " ") &&
                    e.target === e.currentTarget
                  ) {
                    e.preventDefault();
                    e.stopPropagation();
                    open?.(i);
                  }
                }}
                onClick={() => open?.(i)}
              >
                {r.map((v, j) => (
                  <td key={j}>{v}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {!rows.length && (
        <div className="empty" role="status">
          <I.SearchX />
          <b>Нет записей</b>
          <span>Проверьте запрос и фильтры.</span>
        </div>
      )}
    </div>
  );
}
function Modal({ children, title, close, small = false }) {
  const ref = useRef<HTMLDialogElement>(null);
  const pending = title === "Выполняем действие…";
  async function dismiss() {
    const el = ref.current!;
    if (pending) return;
    if (el.dataset.closing) {
      // Route a second Escape to the panel underneath during the exit.
      const previous = el.previousElementSibling;
      if (previous instanceof HTMLDialogElement && previous.open)
        previous.dispatchEvent(new Event("cancel", { cancelable: true }));
      return;
    }
    el.dataset.closing = "true";
    await Promise.allSettled(el.getAnimations().map((a) => a.finished));
    if (el.isConnected) close();
  }
  React.useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    if (title === "Поиск") el.querySelector("input")?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={small ? "small" : ""}
      data-instant={title === "Поиск" || pending}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !e.currentTarget.dataset.closing)
          dismiss();
      }}
    >
      <div
        className="wrap"
        onKeyDownCapture={(e) => {
          if (ref.current?.dataset.closing && e.key !== "Escape")
            e.preventDefault();
        }}
      >
        <div className="row bar">
          {!pending && !small && (
            <button onClick={dismiss} aria-label="Назад">
              <I.ArrowLeft />
            </button>
          )}
          <h2>{title}</h2>
          {!pending && (
            <button className="end flat" aria-label="Закрыть" onClick={dismiss}>
              <I.X />
            </button>
          )}
        </div>
        {children}
      </div>
    </dialog>
  );
}
type Panel = { kind: string; item: any; tab?: number };
function App() {
  const [db, set] = state(seed),
    [page, pg] = state(0),
    [ticket, focus] = state<Ticket | null>(null),
    [role, roleTo] = state(1),
    [brand, brandTo] = state(""),
    [dark, theme] = state(false),
    [color, accent] = state("#ff681c"),
    [tab, tabTo] = state(0),
    [filters, F] = state<Record<string, string>>({}),
    [checked, C] = state<number[]>([]),
    [cursor, K] = state(-1),
    [stack, S] = state<Panel[]>([]),
    [popup, P] = state(""),
    [query, Q] = state(""),
    [toast, T] = state(""),
    [busy, B] = state(false),
    [fail, Fail] = state(false),
    [draft, D] = state<Record<number, string>>({}),
    [note, N] = state(false),
    [extra, E] = state(false),
    [compact, collapse] = state(false),
    [clock, tick] = state(0),
    [confirm, ask] = state<{ text: string; go: () => void } | null>(null),
    [comment, H] = state(""),
    [form, U] = state<any>({}),
    [period, Period] = state(""),
    [status, Status] = state(""),
    [updated, setUpdated] = state(() => date().slice(-5)),
    [loading, L] = state(true);
  const retry = useRef<null | (() => void)>(null);
  useEffect(() => {
    const timer = setInterval(() => tick((v) => v + 1), 1000);
    setTimeout(() => L(false), 380);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (toast && !retry.current) {
      const id = setTimeout(() => T(""), 3300);
      return () => clearTimeout(id);
    }
  }, [toast]);
  function run(fn: () => void, msg = "Изменения сохранены", again = false) {
    if (busy) return;
    B(true);
    T("");
    retry.current = null;
    setTimeout(() => {
      B(false);
      if (fail && !again) {
        Fail(false);
        retry.current = () => run(fn, msg, true);
        T("Не удалось выполнить действие");
        return;
      }
      fn();
      setUpdated(date().slice(-5));
      set({ ...db });
      T(msg);
    }, 380);
  }
  function clear() {
    F({});
    C([]);
    K(-1);
    E(false);
  }
  function home(i = 0) {
    retry.current = null;
    T("");
    pg(i);
    focus(null);
    P("");
    S([]);
    clear();
    tabTo(0);
  }
  function visit(t: Ticket) {
    if (retry.current) {
      retry.current = null;
      T("");
    }
    if (page !== 0) {
      clear();
      tabTo(0);
    }
    focus(t);
    pg(0);
    S([]);
    P("");
    N(false);
    C([]);
    K(-1);
  }
  function push(kind: string, item: any, tab = 0) {
    if (retry.current) {
      retry.current = null;
      T("");
    }
    P("");
    if (kind === "Игрок") {
      Period("");
      Status("");
    }
    if (kind === "Заявка") H("");
    S((s) => [...s.slice(0, 1), { kind, item, tab }]);
  }
  const back = () => {
    if (retry.current) {
      retry.current = null;
      T("");
    }
    S((s) => s.slice(0, -1));
  };
  const visible = (p: Player) => !brand || p.brand === brand,
    people = db.players.filter(visible),
    tickets = db.tickets.filter((t) => visible(t.p)),
    requests = db.requests.filter((r) => visible(r.t.p)),
    rounds = db.rounds.filter((r) => visible(r.p)),
    logs = db.audit.filter(
      (a) => visible(a.t.p) && (role >= 2 || role === a.actor),
    );
  const groups = [
    tickets,
    tickets.filter((t) => t.a === role),
    tickets.filter((t) => t.a < 0),
    tickets.filter((t) => t.s === 3),
  ];
  const f = filters,
    ok = (k, v) => !f[k] || f[k] === v,
    filter = (k, v) => {
      F({ ...f, [k]: v });
      C([]);
      K(-1);
    },
    pick = (k, options) => (
      <Select
        key={k}
        label={k}
        options={options}
        value={f[k]}
        on={(v) => filter(k, v)}
      />
    );
  const playerText = (p) => [p.id, p.name, p.email, p.phone].join(" ");
  const [sort, setSort] = state<Sort>({ column: 9, direction: 1 });
  const ticketValues = (t: Ticket) => [
    null,
    t.id,
    t.title,
    t.p.name,
    t.p.brand,
    t.cat,
    priorities.indexOf(t.priority),
    t.s,
    staff[t.a] ?? null,
    t.s === 4 ? null : t.sla,
    t.updated,
  ];
  const queue = groups[tab]
    .filter(
      (t) =>
        match("#" + t.id + " " + t.title + " " + playerText(t.p), f.q) &&
        ok("Статус", statuses[t.s]) &&
        ok("Приоритет", t.priority) &&
        ok("Категория", t.cat) &&
        ok("Исполнитель", staff[t.a] || "Не назначен") &&
        ok("VIP", t.p.vip ? "Только VIP" : "Без VIP"),
    )
    .sort((a, b) =>
      compare(
        ticketValues(a)[sort.column],
        ticketValues(b)[sort.column],
        sort.direction,
      ),
    );
  const order = ticket && queue.includes(ticket) ? queue : tickets;
  const returnTo = useRef<number | null>(null);
  React.useLayoutEffect(() => {
    if (ticket) {
      document
        .querySelector<HTMLElement>(".workspace h1")
        ?.focus({ preventScroll: true });
      return;
    }
    if (returnTo.current !== null && !loading) {
      const index = queue.findIndex((t) => t.id === returnTo.current);
      returnTo.current = null;
      const row =
        document.querySelectorAll<HTMLElement>("main tbody tr")[
          Math.max(0, index)
        ];
      row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: "nearest" });
    }
  }, [ticket, loading]);
  function lookup() {
    Q("");
    P("Поиск");
  }
  React.useLayoutEffect(() => {
    function key(e: KeyboardEvent) {
      if (busy || stack.length || popup || confirm) return;
      if ((e.ctrlKey || e.metaKey) && e.code === "KeyK") {
        e.preventDefault();
        lookup();
        return;
      }
      if (
        page ||
        ticket ||
        /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)
      )
        return;
      if (e.ctrlKey || e.altKey || e.metaKey || loading) return;
      if (e.code === "KeyJ" || e.code === "KeyK") {
        const current = document.activeElement?.closest(
          "tbody tr",
        ) as HTMLTableRowElement | null;
        const pos = current?.sectionRowIndex ?? cursor;
        const next = Math.max(
          0,
          Math.min(queue.length - 1, pos + (e.code === "KeyJ" ? 1 : -1)),
        );
        K(next);
        const row =
          document.querySelectorAll<HTMLElement>("main tbody tr")[next];
        row?.focus({ preventScroll: true });
        row?.scrollIntoView({ block: "nearest" });
      }
      if (e.key === "Enter" && e.target === document.body && queue[cursor])
        visit(queue[cursor]);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function record(t: Ticket, action: string, detail: string, kind = "system") {
    t.updated = date();
    t.feed.push({
      who: kind === "system" ? "Система" : staff[role],
      kind,
      time: t.updated,
      text: kind === "system" ? action + " · " + detail : detail,
    });
    db.audit.unshift({ t, actor: role, action, detail, time: t.updated });
    if (kind !== "reply") t.p.notes.unshift(action + " · " + detail);
  }
  function change(list: Ticket[], v: string, assign = false) {
    run(() => {
      list.forEach((t) => {
        if (assign) t.a = staff.indexOf(v);
        else t.s = statuses.indexOf(v);
        record(t, assign ? "Исполнитель" : "Статус", v || "Не назначен");
      });
      C([]);
    });
  }
  function sla(t: Ticket) {
    let n = t.sla - clock,
      a = Math.abs(n);
    return t.s === 4 ? (
      "—"
    ) : (
      <code className={n < 0 ? "danger" : n < 720 ? "warn" : "good"}>
        {n < 0 ? (
          "−"
        ) : n < 720 ? (
          <I.Timer aria-label="Осталось менее 20% времени" />
        ) : (
          ""
        )}
        {[Math.floor(a / 3600), Math.floor(a / 60) % 60, a % 60]
          .map((x) => String(x).padStart(2, "0"))
          .join(":")}
      </code>
    );
  }
  const name = (p) => (
    <span className="person">
      <Avatar name={p.name} />
      <span>
        {p.name}
        <small>{p.id}</small>
      </span>
      {p.vip && <I.Crown className="gold" size={13} />}
    </span>
  );
  const count = requests.filter((r) => r.status === "Ожидает").length,
    unread = requests.filter((r) => r.owner === role && r.unread);
  function listing() {
    if (page === 0)
      return (
        <Table
          cursor={cursor}
          controlled={sort}
          onSort={(next) => {
            setSort(next);
            K(-1);
          }}
          heads={[
            <input
              type="checkbox"
              aria-label="Выбрать все"
              ref={(el) => {
                if (el)
                  el.indeterminate =
                    checked.length > 0 && checked.length < queue.length;
              }}
              checked={!!queue.length && checked.length === queue.length}
              onChange={(e) =>
                C(e.target.checked ? queue.map((t) => t.id) : [])
              }
            />,
            "Номер",
            "Тема",
            "Игрок",
            "Бренд",
            "Категория",
            "Приоритет",
            "Статус",
            "Исполнитель",
            "SLA",
            "Обновлён",
          ]}
          rows={queue.map((t) => [
            <input
              type="checkbox"
              aria-label={"Выбрать " + t.id}
              checked={checked.includes(t.id)}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) =>
                C(
                  e.target.checked
                    ? [...checked, t.id]
                    : checked.filter((i) => i !== t.id),
                )
              }
            />,
            <code>#{t.id}</code>,
            <b>{t.title}</b>,
            name(t.p),
            t.p.brand,
            t.cat,
            <span className={"priority p" + priorities.indexOf(t.priority)}>
              <i />
              {t.priority}
            </span>,
            <Tag value={statuses[t.s]} />,
            t.a < 0 ? (
              <em>Не назначен</em>
            ) : (
              <span className="person">
                <Avatar name={staff[t.a]} />
                {staff[t.a]}
              </span>
            ),
            sla(t),
            <time>{t.updated}</time>,
          ])}
          open={(i) => visit(queue[i])}
        />
      );
    if (page === 1) {
      const list = people.filter(
        (p) =>
          match(playerText(p), f.q) &&
          ok("KYC", p.kyc) &&
          ok("VIP", p.vip || "Без VIP"),
      );
      return (
        <Table
          heads={[
            "Игрок",
            "Бренд",
            "Страна",
            "Email",
            "VIP",
            "KYC",
            "Баланс",
            "Статус",
          ]}
          values={list.map((p) => [
            p.name,
            p.brand,
            p.country,
            p.email,
            p.vip,
            p.kyc,
            p.cash,
            p.blocked ? "Самоисключение" : "Активен",
          ])}
          rows={list.map((p) => [
            name(p),
            p.brand,
            p.country,
            p.email,
            p.vip || "—",
            <Tag value={p.kyc} />,
            money(p.cash, p),
            p.blocked ? "Самоисключение" : "Активен",
          ])}
          open={(i) => push("Игрок", list[i])}
        />
      );
    }
    if (page === 2) {
      const list = rounds.filter(
        (r) =>
          match(r.id + r.p.name + r.p.id, f.q) &&
          ok("Провайдер", r.provider) &&
          ok("Игра", r.game) &&
          ok("Статус", r.status) &&
          ok("Сверка", r.win !== r.paid ? "Расхождение" : "Совпадает"),
      );
      return (
        <Table
          heads={[
            "Раунд",
            "Игрок",
            "Бренд",
            "Игра",
            "Провайдер",
            "Время",
            "Статус",
            "Аномалия",
            "Разница",
          ]}
          values={list.map((r) => [
            r.id,
            r.p.name,
            r.p.brand,
            r.game,
            r.provider,
            r.time,
            r.status,
            r.anomaly,
            r.win - r.paid,
          ])}
          rows={list.map((r) => [
            r.id,
            name(r.p),
            r.p.brand,
            r.game,
            r.provider,
            r.time,
            <Tag value={r.status} />,
            <strong className="danger">{r.anomaly}</strong>,
            money(r.win - r.paid, r.p),
          ])}
          open={(i) => push("Раунд", list[i])}
        />
      );
    }
    if (page === 3) {
      const list = requests.filter(
        (r) =>
          match([r.id, r.t.id, r.rid, r.t.p.name, r.t.p.id].join(" "), f.q) &&
          ok("Статус", label(r)) &&
          ok("Инициатор", staff[r.owner]) &&
          r.amount >= Number(f.min || 0) &&
          r.amount <= Number(f.max || Infinity),
      );
      return (
        <Table
          heads={[
            "№",
            "Тип",
            "Игрок",
            "Сумма",
            "Инициатор",
            "Тикет",
            "Раунд",
            "Время",
            "Статус",
          ]}
          values={list.map((r) => [
            r.id,
            r.type,
            r.t.p.name,
            r.amount,
            staff[r.owner],
            r.t.id,
            r.rid,
            r.time,
            label(r),
          ])}
          rows={list.map((r) => [
            r.id,
            r.type,
            name(r.t.p),
            amount(r),
            <>
              {staff[r.owner]}
              <small>{roles[r.owner]}</small>
            </>,
            "#" + r.t.id,
            r.rid || "—",
            r.time,
            <Tag value={label(r)} />,
          ])}
          open={(i) => push("Заявка", list[i])}
        />
      );
    }
    const list = logs.filter(
      (l) =>
        match(l.detail + l.t.id + l.t.p.name, f.q) &&
        ok("Сотрудник", staff[l.actor]) &&
        ok("Действие", l.action),
    );
    return (
      <Table
        heads={[
          "Время",
          "Сотрудник",
          "Роль",
          "Действие",
          "Объект",
          "Детали",
          "Бренд",
        ]}
        values={list.map((l) => [
          l.time,
          staff[l.actor],
          roles[l.actor],
          l.action,
          l.t.id,
          l.detail,
          l.t.p.brand,
        ])}
        rows={list.map((l) => [
          l.time,
          staff[l.actor],
          roles[l.actor],
          l.action,
          "#" + l.t.id,
          <div className="detail">{l.detail}</div>,
          l.t.p.brand,
        ])}
        open={(i) => visit(list[i].t)}
      />
    );
  }
  const label = (r: Request) =>
    r.status === "Ожидает" && role === 2 && r.amount > 1000
      ? "Требует Head"
      : r.status;
  const amount = (r: Request) =>
    r.type === "Фриспины" ? r.amount + " FS" : money(r.amount, r.t.p);
  const selected = queue.filter((t) => checked.includes(t.id));
  function listPage() {
    return (
      <main key={page}>
        <div className="row title">
          <h1>{pages[page]}</h1>
          <span className="total">
            {
              [
                tickets.length,
                people.length,
                rounds.length,
                requests.length,
                0,
                logs.length,
              ][page]
            }
          </span>
          <div className="end row muted">
            <span>Обновлено в {updated}</span>
            <button
              aria-label="Обновить"
              onClick={() => {
                L(true);
                setTimeout(() => {
                  setUpdated(date().slice(-5));
                  L(false);
                }, 400);
              }}
            >
              <I.RefreshCw className={loading ? "spinning" : ""} />
            </button>
          </div>
        </div>
        {!page && (
          <div className="tabs">
            <TabLine active={tab} />
            {tabs.map((x, i) => (
              <button
                key={x}
                className={tab === i ? "active" : ""}
                aria-pressed={tab === i}
                onClick={() => {
                  tabTo(i);
                  clear();
                }}
              >
                {x}
                <span>{groups[i].length}</span>
              </button>
            ))}
          </div>
        )}
        <div className="box">
          <div className="row tools">
            <label className="search">
              <I.Search />
              <input
                placeholder={
                  [
                    "Поиск по тикетам",
                    "Имя, ID, email или телефон",
                    "Раунд или игрок",
                    "Заявка, тикет или игрок",
                    "",
                    "Детали или тикет",
                  ][page]
                }
                aria-label={"Поиск · " + pages[page]}
                value={f.q || ""}
                onChange={(e) => filter("q", e.target.value)}
              />
            </label>
            {!page ? (
              <>
                {pick("Статус", statuses)}
                {pick("Приоритет", priorities)}
                {pick("Категория", cats)}
                <button
                  className="end primary"
                  aria-expanded={extra}
                  onClick={() => E(!extra)}
                >
                  <I.SlidersHorizontal />
                  Фильтры <I.ChevronDown />
                </button>
              </>
            ) : page === 1 ? (
              <>
                {pick("KYC", ["Пройден", "На проверке"])}
                {pick("VIP", ["Gold", "Platinum", "Silver", "Без VIP"])}
              </>
            ) : page === 2 ? (
              <>
                {pick("Провайдер", providers)}
                {pick("Игра", games)}
                {pick("Статус", [
                  "Завершён",
                  "В процессе",
                  "Не закрыт",
                  "Отменён",
                ])}
                {pick("Сверка", ["Расхождение", "Совпадает"])}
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
                {pick("Инициатор", staff)}
                {["min", "max"].map((k, i) => (
                  <input
                    key={k}
                    type="number"
                    aria-label={i ? "Сумма до" : "Сумма от"}
                    placeholder={i ? "Сумма до" : "Сумма от"}
                    value={f[k] || ""}
                    onChange={(e) => filter(k, e.target.value)}
                  />
                ))}
              </>
            ) : (
              <>
                {pick("Сотрудник", role >= 2 ? staff : [staff[role]])}
                {pick("Действие", [...new Set(logs.map((a) => a.action))])}
              </>
            )}
            {Object.values(f).some(Boolean) && (
              <button onClick={clear}>Сбросить фильтры</button>
            )}
          </div>
          <Toolbar open={extra}>
            <div className="row tools">
              {pick("Исполнитель", [...staff, "Не назначен"])}
              {pick("VIP", ["Только VIP", "Без VIP"])}
              <Select
                label="Все бренды"
                value={brand}
                options={brands}
                on={switchBrand}
              />
            </div>
          </Toolbar>
          <Toolbar open={!!checked.length}>
            <div className="row tools">
              Выбрано {checked.length}
              <button onClick={() => change(selected, staff[role], true)}>
                Назначить на себя
              </button>
              <Select
                label="Сменить статус"
                value=""
                options={statuses}
                on={(v) => v && change(selected, v)}
              />
              {role >= 2 && (
                <Select
                  label="Назначить"
                  value=""
                  options={staff}
                  on={(v) => v && change(selected, v, true)}
                />
              )}
            </div>
          </Toolbar>
          {loading ? (
            <div
              className="skeleton"
              role="status"
              aria-label="Загрузка данных"
            />
          ) : (
            listing()
          )}
          {!page && (
            <footer className="row">
              Показано {queue.length} из {groups[tab].length}
              <span className="end row">
                <kbd>J</kbd>
                <kbd>K</kbd> Навигация　<kbd>Enter</kbd> Открыть тикет
              </span>
            </footer>
          )}
        </div>
      </main>
    );
  }
  function switchBrand(v) {
    retry.current = null;
    T("");
    brandTo(v);
    clear();
    focus(null);
  }

  function start(t: Ticket, r?: Data["rounds"][number], bonus = false) {
    if (t.p.blocked) return;
    U({
      t,
      rid: r?.id || "",
      value: r ? r.win - r.paid : "",
      type: bonus ? "Бонусные деньги" : "Начисление",
      wallet: bonus ? "bonus" : "cash",
      reason: r ? "Ошибка выплаты" : "",
      text: r ? "Выигрыш не зачислен по раунду " + r.id + "." : "",
      x: 10,
      days: 7,
      bonus,
    });
    push(bonus ? "Выдать бонус" : "Корректировка", t);
  }
  function actions(t: Ticket) {
    return (
      <>
        <div className="row">
          <button
            title={t.p.blocked ? "Самоисключение" : ""}
            disabled={t.p.blocked}
            onClick={() => start(t)}
          >
            <I.Wallet />
            Корректировка
          </button>
          <button
            disabled={t.p.blocked}
            onClick={() => start(t, undefined, true)}
          >
            <I.Gift />
            Выдать бонус
          </button>
        </div>
      </>
    );
  }
  function summary(p: Player, t: Ticket) {
    return (
      <>
        <div className="row">
          {name(p)}
          <b>{p.vip}</b>
          <span className="end">{p.brand}</span>
        </div>
        <p>
          {p.country} · {p.blocked ? "Заблокирован" : "Активен"} · KYC{" "}
          <Tag value={p.kyc} />
        </p>
        <div className="balance">
          <span>
            Реальный
            <Amount value={money(p.cash, p)} />
          </span>
          <span>
            Бонусный
            <Amount value={money(p.bonus, p)} />
          </span>
        </div>
        {p.blocked && (
          <p className="alert">
            Самоисключение до 30.06.2027. Финансовые операции запрещены.
          </p>
        )}
        {actions(t)}
      </>
    );
  }
  function workspace(t: Ticket) {
    const p = t.p,
      i = order.indexOf(t),
      key = t.id * 2 + Number(note),
      text = draft[key] || "",
      write = (v) => D({ ...draft, [key]: v }),
      rs = rounds.filter((r) => r.p === p),
      tx = db.tx.filter((x) => x.p === p);
    const block = (n, body) => (
      <section>
        <button className="flat full" onClick={() => push("Игрок", p, n)}>
          {n === 4 ? "Ограничения" : sections[n]}
          <I.ChevronRight className="end" />
        </button>
        {body}
      </section>
    );
    return (
      <div role="main" className="workspace" key={t.id}>
        <article>
          <section>
            <div className="row">
              <button
                onClick={() => {
                  returnTo.current = t.id;
                  focus(null);
                }}
              >
                <I.ArrowLeft />
                Очередь
              </button>
              <code>#{t.id}</code>
              <button
                className="end"
                aria-label="Предыдущий"
                disabled={!i}
                onClick={() => visit(order[i - 1])}
              >
                <I.ChevronLeft />
              </button>
              <button
                aria-label="Следующий"
                disabled={i === order.length - 1}
                onClick={() => visit(order[i + 1])}
              >
                <I.ChevronRight />
              </button>
            </div>
            <h1 tabIndex={-1}>{t.title}</h1>
            <div className="row wraprow">
              <Select
                options={statuses}
                name="Статус тикета"
                value={statuses[t.s]}
                on={(v) => change([t], v)}
              />
              <span className={"priority p" + priorities.indexOf(t.priority)}>
                <i />
                {t.priority}
              </span>
              <span>{t.cat}</span>
              {role >= 2 ? (
                <Select
                  options={staff}
                  name="Исполнитель"
                  label="Не назначен"
                  value={staff[t.a]}
                  on={(v) => change([t], v, true)}
                />
              ) : (
                <>
                  <span className="person">
                    <I.UserRound />
                    {staff[t.a] || "Не назначен"}
                  </span>
                  {role !== t.a && (
                    <button onClick={() => change([t], staff[role], true)}>
                      На себя
                    </button>
                  )}
                </>
              )}{" "}
              <span className="person">SLA {sla(t)}</span>
            </div>
          </section>
          <div
            className="feed"
            role="log"
            aria-label="Переписка"
            ref={(el) => {
              if (el && el.dataset.len !== String(t.feed.length)) {
                el.scrollTop = el.scrollHeight;
                el.dataset.len = String(t.feed.length);
              }
            }}
          >
            {t.feed.map((m, i) => (
              <div className={"msg " + m.kind} key={i}>
                <div className="row">
                  <b>{m.who}</b>
                  {m.kind === "note" && "Внутренняя заметка"}
                  <time>{m.time}</time>
                </div>
                {m.text.split(/(R-\d+|TX-\d+|№\d+)/).map((part, k) => {
                  let item =
                    rs.find((r) => r.id === part) ||
                    tx.find((x) => x.id === part) ||
                    requests.find((x) => "№" + x.id === part);
                  return item ? (
                    <button
                      className="link"
                      key={k}
                      onClick={() =>
                        push(
                          part.startsWith("R")
                            ? "Раунд"
                            : part.startsWith("№")
                              ? "Заявка"
                              : "Транзакция",
                          item,
                        )
                      }
                    >
                      {part}
                    </button>
                  ) : (
                    part
                  );
                })}
              </div>
            ))}
          </div>
          <section>
            <div className="row">
              {["Ответ игроку", "Внутренняя заметка"].map((x, i) => (
                <button
                  key={x}
                  aria-pressed={+note === i}
                  className={+note === i ? "chosen" : "flat"}
                  onClick={() => N(!!i)}
                >
                  {x}
                </button>
              ))}
            </div>
            <textarea
              aria-label={note ? "Внутренняя заметка" : "Ответ игроку"}
              className={note ? "note" : ""}
              value={text}
              placeholder={
                note ? "Видно только сотрудникам" : "Напишите ответ…"
              }
              onChange={(e) => write(e.target.value)}
            />
            <div className="row">
              <Select
                label="Шаблоны"
                value=""
                options={templates}
                on={(v) => write(text + v)}
              />
              <Select
                label="Добавить ссылку"
                value=""
                options={[...rs, ...tx].map((x) => x.id)}
                on={(v) => write(text + " " + v + " ")}
              />
              <button
                className="primary end"
                disabled={!text.trim()}
                onClick={() =>
                  run(() => {
                    record(
                      t,
                      note ? "Заметка" : "Ответ",
                      text,
                      note ? "note" : "reply",
                    );
                    write("");
                  })
                }
              >
                <I.Send />
                {note ? "Сохранить" : "Отправить"}
              </button>
            </div>
          </section>
        </article>
        <aside>
          <section>
            <h2>Игрок</h2>
            {summary(p, t)}
            <button className="link" onClick={() => push("Игрок", p)}>
              Открыть полную карточку <I.ArrowUpRight />
            </button>
          </section>
          {block(
            4,
            p.blocked ? "Самоисключение" : "Лимит депозита · 2 000 € / месяц",
          )}
          {block(
            2,
            rs.slice(0, 5).map((r) => (
              <button
                title={r.anomaly || r.status}
                className={"flat full " + (r.anomaly ? "danger" : "")}
                key={r.id}
                onClick={() => push("Раунд", r)}
              >
                {r.anomaly && (
                  <>
                    <I.TriangleAlert />
                    <span className="sr">{r.anomaly}</span>
                  </>
                )}
                {r.id} · {r.game}
                <code className="end">{money(r.bet, p)}</code>
              </button>
            )),
          )}
          {block(
            1,
            tx.slice(0, 5).map((x) => (
              <button
                key={x.id}
                className="flat full"
                onClick={() => push("Транзакция", x)}
              >
                {x.id} · {x.type}
                <code className="end">{money(x.sum, p)}</code>
              </button>
            )),
          )}
          {block(
            5,
            tickets
              .filter((x) => x.p === p && x !== t)
              .map((x) => (
                <button key={x.id} className="link" onClick={() => visit(x)}>
                  #{x.id} {x.title}
                </button>
              )),
          )}
          {block(6, p.notes[0])}
        </aside>
      </div>
    );
  }
  function card(p: Player, n: number) {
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
    const get = (x) => (n === 5 ? statuses[x.s] : x.status || x.action);
    const list = data.filter((x) => {
      const [d, m, y, h, min] = (x.time || x.updated)
        .split(/[. :]/)
        .map(Number);
      return (
        (!period ||
          Date.now() - Number(new Date(y, m - 1, d, h, min)) <
            Number(period) * 86400000) &&
        (!status || get(x) === status)
      );
    });
    return (
      <>
        <div className="row wraprow">
          {sections.map((s, i) => (
            <button
              aria-pressed={n === i}
              className={n === i ? "chosen" : "flat"}
              key={s}
              onClick={() => {
                Period("");
                Status("");
                S(stack.map((x) => (x.item === p ? { ...x, tab: i } : x)));
              }}
            >
              {s}
            </button>
          ))}
        </div>
        <h2>
          {p.name} · {p.id}
        </h2>
        {!n ? (
          <>
            {summary(p, ts[0])}
            <p>
              {p.email} · {p.phone}
            </p>
          </>
        ) : n === 4 ? (
          <p className={p.blocked ? "alert" : ""}>
            {p.blocked
              ? "Самоисключение до 30.06.2027 · Аккаунт заблокирован"
              : "Блокировок нет · Лимит депозита 2 000 € / месяц"}
          </p>
        ) : n === 6 ? (
          p.notes.map((x, i) => (
            <p key={i} className="note msg">
              {x}
            </p>
          ))
        ) : (
          <>
            <div className="row">
              <select
                aria-label="Период"
                value={period}
                onChange={(e) => Period(e.target.value)}
              >
                <option value="">Всё время</option>
                <option value="1">За сутки</option>
                <option value="7">За неделю</option>
              </select>
              <Select
                label={n === 7 ? "Действие" : "Статус"}
                value={status}
                options={[...new Set(data.map(get))]}
                on={Status}
              />
            </div>
            <Table
              heads={[
                "Время",
                "Объект",
                "Детали",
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
                get(x),
              ])}
              rows={list.map((x) => [
                x.time || x.updated,
                n === 7 ? staff[x.actor] : x.id,
                <div className="detail">
                  {n === 7
                    ? x.detail
                    : n === 5
                      ? x.title
                      : n === 2
                        ? x.game + " " + x.anomaly
                        : n === 1
                          ? x.type + " " + money(x.sum, p)
                          : x.type + " " + amount(x) + " " + x.terms}
                </div>,
                get(x),
              ])}
              open={(i) =>
                n === 5 || n === 7
                  ? visit(list[i].t || list[i])
                  : push(
                      n === 1 ? "Транзакция" : n === 2 ? "Раунд" : "Заявка",
                      list[i],
                    )
              }
            />
          </>
        )}
      </>
    );
  }
  function existing(id) {
    return id && requests.find((x) => x.rid === id && x.status !== "Отклонена");
  }
  function reconcile(r) {
    return (
      <p className={r.win !== r.paid ? "alert" : "note msg"}>
        Провайдер · {money(r.win, r.p)}　Кошелёк · {money(r.paid, r.p)}
        <br />
        Расхождение {money(r.win - r.paid, r.p)}
      </p>
    );
  }
  function round(r: Data["rounds"][number]) {
    const { p } = r,
      req = existing(r.id),
      rollback = r.status === "Отменён",
      stuck = r.anomaly === "Раунд завис" || r.status === "В процессе",
      missing = r.win !== r.paid;
    return (
      <>
        <h2>
          {r.id} · {r.game}
        </h2>
        {r.provider} · {p.brand} · {r.time} <Tag value={r.status} />
        <p>
          {p.name}
          {r.anomaly && " · " + r.anomaly}
        </p>
        <h3>Сверка</h3>
        {reconcile(r)}
        {req ? (
          <button onClick={() => push("Заявка", req)}>
            Корректировка №{req.id} · {req.status}
          </button>
        ) : (
          <button
            className="primary"
            disabled={!missing || p.blocked}
            title={
              p.blocked ? "Самоисключение" : !missing ? "Нет расхождения" : ""
            }
            onClick={() =>
              start(
                ticket?.p === p ? ticket : tickets.find((t) => t.p === p)!,
                r,
              )
            }
          >
            Создать корректировку
          </button>
        )}
        {!req && (!missing || p.blocked) && (
          <p className="muted">
            {p.blocked
              ? "Самоисключение запрещает корректировку."
              : "Суммы совпадают. Корректировка не требуется."}
          </p>
        )}
        <h3>Хронология</h3>
        <Table
          values={["Ставка", rollback ? "Возврат" : "Результат", "Выплата"].map(
            (x, i) => [
              x,
              i && stuck ? null : r.time,
              [r.bet, r.win, r.paid][i],
              ["Платформа", "Провайдер", "Кошелёк"][i],
            ],
          )}
          heads={["Шаг", "Время", "Сумма", "Источник"]}
          rows={["Ставка", rollback ? "Возврат" : "Результат", "Выплата"].map(
            (x, i) => [
              x,
              i && stuck ? "Ожидание" : r.time,
              money([r.bet, r.win, r.paid][i], p),
              ["Платформа", "Провайдер", "Кошелёк"][i],
            ],
          )}
        />
        <h3>Журнал колбэков</h3>
        {(stuck ? ["bet"] : ["bet", rollback ? "rollback" : "win"]).map(
          (x, i) => (
            <details key={x}>
              <summary>
                {x} · {r.time} · HTTP{" "}
                <span className={i && missing ? "danger" : "good"}>
                  {i && missing ? "504 Timeout" : "200"}
                </span>{" "}
                · Повторов{" "}
                {i && missing ? 3 : r.anomaly.startsWith("Дубль") ? 1 : 0}
              </summary>
              <pre>
                {JSON.stringify(
                  { type: x, round: r.id, amount: i ? r.win : r.bet },
                  null,
                  2,
                )}
              </pre>
            </details>
          ),
        )}
      </>
    );
  }
  function apply(r: Request) {
    const p = r.t.p;
    if (r.type !== "Фриспины") {
      const key = r.wallet === "cash" ? "cash" : "bonus",
        sum = r.type === "Списание" ? -r.amount : r.amount;
      p[key] = Math.round((p[key] + sum) * 100) / 100;
      db.tx.unshift({
        p,
        id: "TX-" + (95000 + db.tx.length),
        sum,
        type: r.type,
        time: date(),
        method: key === "cash" ? "Реальный" : "Бонусный",
        status: "Выполнена",
      });
      const rd = rounds.find((x) => x.id === r.rid);
      if (rd && key === "cash") {
        rd.paid += sum;
        if (rd.win === rd.paid) {
          rd.anomaly = "";
          rd.status = "Завершён";
        }
      }
    }
  }
  function requestPanel(r: Request) {
    const rd = rounds.find((x) => x.id === r.rid),
      own = r.owner === role,
      limit = role === 2 && r.amount > 1000,
      why = own
        ? "Нельзя рассматривать свою заявку"
        : role < 2
          ? "Нужна роль тимлида или Head"
          : limit
            ? "Требует Head"
            : "";
    const decide = (yes: boolean) =>
      ask({
        text:
          (yes ? "Одобрить" : "Отклонить") +
          " заявку №" +
          r.id +
          " · " +
          r.t.p.name +
          " · " +
          r.type +
          " " +
          amount(r) +
          "?",
        go: () =>
          run(
            () => {
              if (r.status !== "Ожидает") return;
              r.status = yes ? "Одобрена" : "Отклонена";
              r.decision = staff[role] + " · " + comment;
              r.unread = true;
              if (yes) apply(r);
              record(
                r.t,
                yes ? "Заявка одобрена" : "Заявка отклонена",
                "№" + r.id + " · " + amount(r) + " " + comment,
              );
              S([]);
            },
            "Заявка №" + r.id + " обработана",
          ),
      });
    return (
      <>
        <h2>
          №{r.id} · {r.type} · {amount(r)}
        </h2>
        <Tag value={label(r)} />
        <p>
          {r.t.p.name} · {r.t.p.brand} · {r.time}
        </p>
        <p>{r.wallet === "cash" ? "Реальный" : "Бонусный"} кошелёк</p>
        <p>
          {staff[r.owner]} · {roles[r.owner]}
        </p>
        <p>
          {r.reason} {r.terms}
        </p>
        <button className="link" onClick={() => visit(r.t)}>
          Тикет #{r.t.id} · {r.t.title}
        </button>
        {rd && (
          <>
            <button
              className="link round-ref"
              onClick={() => push("Раунд", rd)}
            >
              {rd.id}
            </button>
            {reconcile(rd)}
          </>
        )}
        {r.status === "Ожидает" ? (
          <>
            <label className="decision">
              Комментарий · обязателен при отклонении
              <textarea
                disabled={!!why}
                placeholder="Объясните решение"
                value={comment}
                onChange={(e) => H(e.target.value)}
              />
            </label>
            {why && <p className="alert">{why}</p>}
            <div className="row">
              <button
                title={why}
                className="primary"
                disabled={!!why}
                onClick={() => decide(true)}
              >
                Одобрить
              </button>
              <button
                title={why || "Укажите причину"}
                disabled={!!why || !comment.trim()}
                onClick={() => decide(false)}
              >
                Отклонить
              </button>
            </div>
          </>
        ) : (
          <p>{r.decision}</p>
        )}
      </>
    );
  }

  function editor() {
    const { t, type, value, wallet, rid, reason, text, x, days, bonus } = form,
      p: Player = t.p,
      n = Number(String(value).replace(",", ".")),
      fs = type === "Фриспины",
      before = wallet === "cash" ? p.cash : p.bonus,
      after = before + (fs ? 0 : type === "Списание" ? -n : n),
      validSum =
        n > 0 &&
        n <= 1e9 &&
        /^\d+([.,]\d{1,2})?$/.test(value) &&
        (!fs || Number.isInteger(n)),
      direct = role > 0 && n <= [0, 100, 1000, Infinity][role],
      cta = direct ? "Применить" : "Отправить на апрув",
      dup = existing(rid),
      terms = bonus ? "x" + x + " · " + days + " дн." : "";
    const update = (k, v) => U({ ...form, [k]: v });
    const invalid =
      !validSum ||
      after < 0 ||
      !reason ||
      (!bonus && text.trim().length < 20) ||
      p.blocked ||
      dup ||
      (bonus &&
        (!(x >= 0 && x !== "") ||
          !(days > 0 && Number.isInteger(+days)) ||
          (fs && !Number.isInteger(n))));
    const submit = () =>
      ask({
        text:
          cta +
          " · " +
          type +
          " " +
          (fs ? n + " FS" : money(n, p)) +
          " · " +
          p.name +
          " · " +
          (wallet === "cash" ? "Реальный" : "Бонусный") +
          " кошелёк · #" +
          t.id +
          " " +
          terms +
          "?",
        go: () =>
          run(
            () => {
              if (existing(rid)) return;
              const r = {
                id: db.requests[0].id + 1,
                t,
                amount: n,
                owner: role,
                type,
                wallet,
                reason: reason + " · " + text,
                rid,
                time: date(),
                status: direct ? "Применена" : "Ожидает",
                decision: "",
                terms,
                unread: false,
              };
              db.requests.unshift(r);
              if (direct) apply(r);
              record(
                t,
                direct ? "Операция выполнена" : "Отправлено на апрув",
                "№" + r.id + " · " + type + " " + amount(r) + " · " + r.reason,
              );
              S([]);
            },
            direct ? "Операция выполнена" : "Заявка отправлена на апрув",
          ),
      });
    return (
      <div className="form">
        <h2>
          {p.name} · #{t.id}
        </h2>
        <div className="fields">
          <label>
            {bonus ? "Тип бонуса" : "Направление"}
            <Select
              name={bonus ? "Тип бонуса" : "Направление"}
              options={
                bonus
                  ? ["Фриспины", "Бонусные деньги"]
                  : ["Начисление", "Списание"]
              }
              value={type}
              on={(v) => update("type", v)}
            />
          </label>
          {!bonus && (
            <>
              <label>
                Кошелёк
                <Select
                  name="Кошелёк"
                  options={["Реальный", "Бонусный"]}
                  value={wallet === "cash" ? "Реальный" : "Бонусный"}
                  on={(v) =>
                    update("wallet", v === "Реальный" ? "cash" : "bonus")
                  }
                />
              </label>
              <label>
                Раунд
                <Select
                  name="Раунд"
                  label="Без привязки к раунду"
                  options={rounds.filter((r) => r.p === p).map((r) => r.id)}
                  value={rid}
                  on={(v) => update("rid", v)}
                />
              </label>
            </>
          )}
          {dup && (
            <button className="link" onClick={() => push("Заявка", dup)}>
              Уже есть корректировка №{dup.id}
            </button>
          )}
          <label>
            {fs ? "Количество фриспинов" : "Сумма, " + p.unit}
            <input
              aria-invalid={!!value && !validSum}
              inputMode={fs ? "numeric" : "decimal"}
              placeholder={fs ? "Например, 20" : "0,00"}
              value={value}
              onChange={(e) => update("value", e.target.value)}
            />
          </label>
        </div>
        {value !== "" && !validSum && (
          <span role="alert" className="danger">
            {fs
              ? "Введите целое число от 1 до 1 000 000 000."
              : "Введите сумму от 0,01 до 1 000 000 000 с точностью до сотых."}
          </span>
        )}
        {bonus && (
          <div className="row">
            <label>
              Вейджер, x
              <input
                type="number"
                value={x}
                onChange={(e) => update("x", e.target.value)}
              />
            </label>
            <label>
              Срок, дней
              <input
                type="number"
                value={days}
                onChange={(e) => update("days", e.target.value)}
              />
            </label>
          </div>
        )}
        {bonus &&
          (!(x >= 0 && x !== "") || !(days > 0 && Number.isInteger(+days))) && (
            <span className="danger" role="alert">
              Укажите неотрицательный вейджер и целое число дней от 1.
            </span>
          )}
        <label>
          Причина
          <Select
            name="Причина"
            label="Выберите причину"
            options={[
              "Ошибка выплаты",
              "Ошибка депозита",
              "Компенсация",
              "Лояльность",
              "Другое",
            ]}
            value={reason}
            on={(v) => update("reason", v)}
          />
        </label>
        <label>
          Комментарий {bonus ? "(необязательно)" : "· минимум 20 символов"}
          <textarea
            value={text}
            placeholder={bonus ? "Комментарий" : "Комментарий от 20 символов"}
            onChange={(e) => update("text", e.target.value)}
          />
        </label>
        {!bonus && text.trim().length < 20 && (
          <small>Осталось ввести символов — {20 - text.trim().length}</small>
        )}
        <div className="preview" aria-live="polite">
          <b>
            {wallet === "cash" ? "Реальный" : "Бонусный"} баланс ·{" "}
            {money(before, p)}
            {validSum && !fs && after >= 0 && " → " + money(after, p)}
          </b>
          {after < 0 && <span className="danger">Недостаточно средств</span>}
          {fs && "Для расчёта порога 1 FS = 1 €"}
          <p>
            {!validSum
              ? "Укажите " +
                (fs ? "количество фриспинов" : "сумму") +
                ", чтобы проверить условия апрува."
              : direct
                ? "Будет применено сразу"
                : "Потребуется апрув · " + (n > 1000 ? "Head" : "Тимлид")}
          </p>
        </div>
        <button className="primary" disabled={!!invalid} onClick={submit}>
          {cta}
        </button>
      </div>
    );
  }
  function panel({ kind, item: x, tab }: Panel) {
    switch (kind) {
      case "Игрок":
        return card(x, tab!);
      case "Раунд":
        return round(x);
      case "Заявка":
        return requestPanel(x);
      case "Транзакция":
        return (
          <>
            <h2>
              {x.id} · {x.type}
            </h2>
            {money(x.sum, x.p)} · {x.method} · EXT-{x.id}
            <h3>Хронология</h3>
            <p>{x.time} · Создана</p>
            {x.time} · <Tag value={x.status} />
          </>
        );
      default:
        return editor();
    }
  }
  const results = [
    ...tickets.map((t) => ({
      title: "#" + t.id + " " + t.title,
      go: () => visit(t),
    })),
    ...people.map((p) => ({
      title: playerText(p),
      go: () => push("Игрок", p),
    })),
    ...rounds.map((r) => ({
      title: r.id + " " + r.game,
      go: () => push("Раунд", r),
    })),
    ...db.tx
      .filter((x) => visible(x.p))
      .map((x) => ({
        title: x.id + " " + x.type,
        go: () => push("Транзакция", x),
      })),
  ].filter((x) => match(x.title, query));
  const notice = toast && (
    <div role="status" className="toast" data-timed={!retry.current}>
      {toast}
      {retry.current && (
        <button onClick={() => retry.current?.()}>Повторить</button>
      )}
    </div>
  );
  return (
    <div
      onChangeCapture={() => {
        if (retry.current) {
          retry.current = null;
          T("");
        }
      }}
      data-orange={color === "#ff681c"}
      className={"app " + (dark ? "dark " : "") + (compact ? "compact" : "")}
      style={{ "--accent": color } as React.CSSProperties}
    >
      <nav aria-label="Разделы">
        <div className="logo">
          <svg width="32" height="32" viewBox="0 0 32 32">
            <path fill="var(--accent)" d="M1 29V3h8l14 16V3h8v26h-8L9 13v16Z" />
          </svg>
          <strong>
            NordBet <small>GROUP</small>
          </strong>
        </div>
        <label>РАБОЧЕЕ МЕСТО</label>
        {pages.map((x, i) => {
          const Icon = icons[i];
          return (
            <button
              key={x}
              title={i === 3 && role < 2 ? "Доступно тимлиду и Head" : x}
              aria-label={compact ? x : undefined}
              aria-current={page === i ? "page" : undefined}
              disabled={i === 4 || (i === 3 && role < 2)}
              onClick={() => home(i)}
              className={page === i ? "current" : ""}
            >
              <Icon />
              <span>{x}</span>
              {(i === 0 || i === 3 || i === 4) && (
                <b>{i === 0 ? tickets.length : i === 3 ? count : "Скоро"}</b>
              )}
            </button>
          );
        })}
        <button
          className="bottom"
          title={compact ? "Развернуть меню" : "Свернуть меню"}
          onClick={() => collapse(!compact)}
        >
          <I.PanelLeftClose />
          <span>{compact ? "Развернуть меню" : "Свернуть меню"}</span>
        </button>
      </nav>
      <div className="body">
        <header className="row">
          <I.Layers />
          <Select
            label="Все бренды"
            value={brand}
            options={brands}
            on={switchBrand}
          />
          <button
            className="global"
            title="Глобальный поиск"
            aria-keyshortcuts="Control+k Meta+k"
            onClick={lookup}
          >
            <I.Search />
            <span>Глобальный поиск</span>
            <kbd aria-hidden="true" className="end">
              Ctrl K
            </kbd>
          </button>
          <ThemeButton dark={dark} toggle={() => theme(!dark)} />
          <button
            className="flat"
            aria-label={"Уведомления"}
            title={"Новых уведомлений — " + unread.length}
            onClick={() => P("Уведомления")}
          >
            <I.Bell />
            {unread.length || ""}
          </button>
          <button
            className="flat"
            aria-label="Настройки демо"
            onClick={() => P("Настройки демо")}
          >
            <I.Settings />
          </button>
          <div className="person user">
            <Avatar name={staff[role]} />
            <div>
              {staff[role]}
              <small>{roles[role]}</small>
            </div>
            <I.ChevronDown />
            <select
              aria-label="Роль"
              value={roles[role]}
              onChange={(e) => {
                const i = roles.indexOf(e.target.value);
                retry.current = null;
                T("");
                roleTo(i);
                clear();
                if (page === 3 && i < 2) home();
              }}
            >
              {roles.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
        </header>
        {ticket ? workspace(ticket) : listPage()}
      </div>
      {stack.map((p, i) => (
        <Modal key={i + p.kind} title={p.kind} close={back}>
          {panel(p)}
          {i === stack.length - 1 && notice}
        </Modal>
      ))}
      {popup && (
        <Modal small title={popup} close={() => P("")}>
          {popup === "Настройки демо" ? (
            <>
              <h3>Акцентный цвет</h3>
              <div className="row">
                {["#ff681c", "#64a6ff", "#b599ff", "#36cba0", "#ff89b8"].map(
                  (x, i) => (
                    <button
                      className="swatch"
                      key={x}
                      aria-pressed={color === x}
                      aria-label={
                        [
                          "Оранжевый",
                          "Голубой",
                          "Фиолетовый",
                          "Мятный",
                          "Розовый",
                        ][i]
                      }
                      style={{ background: x, color: "black" }}
                      onClick={() => accent(x)}
                    >
                      {color === x && <I.Check />}
                    </button>
                  ),
                )}
              </div>
              <label className="row failure">
                <input
                  type="checkbox"
                  checked={fail}
                  onChange={() => Fail(!fail)}
                />{" "}
                Ошибка следующего действия
              </label>
              <button
                onClick={() =>
                  ask({
                    text: "Сбросить демо и удалить изменения?",
                    go: () => location.reload(),
                  })
                }
              >
                Сбросить демо
              </button>
            </>
          ) : popup === "Поиск" ? (
            <>
              <input
                autoFocus
                aria-label="Глобальный поиск"
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    query.trim() &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    e.stopPropagation();
                    results[0]?.go();
                  }
                }}
                className="full"
                placeholder="ID, телефон, email или номер тикета"
                value={query}
                onChange={(e) => Q(e.target.value)}
              />
              <p role="status" className="muted">
                {results.length > 20
                  ? "Первые 20 из " + results.length + " · Уточните запрос"
                  : results.length
                    ? "Найдено " + results.length
                    : "Совпадений нет. Проверьте номер или выберите другой бренд."}
              </p>
              {results.slice(0, 20).map((x) => (
                <button
                  key={x.title}
                  className="flat full result"
                  onClick={x.go}
                >
                  {x.title}
                </button>
              ))}
            </>
          ) : unread.length ? (
            unread.map((r) => (
              <button
                key={r.id}
                onClick={() => {
                  r.unread = false;
                  visit(r.t);
                }}
              >
                №{r.id} · {r.status} · #{r.t.id}
              </button>
            ))
          ) : (
            "Нет новых уведомлений"
          )}
        </Modal>
      )}
      {confirm && (
        <Modal small title="Подтверждение" close={() => ask(null)}>
          <p>{confirm.text}</p>
          <div className="row">
            <button
              onClick={(e) =>
                e.currentTarget
                  .closest("dialog")
                  ?.dispatchEvent(new Event("cancel", { cancelable: true }))
              }
            >
              Отмена
            </button>
            <button
              className="primary"
              onClick={() => {
                ask(null);
                confirm.go();
              }}
            >
              Подтвердить
            </button>
          </div>
        </Modal>
      )}
      {busy && (
        <Modal small title="Выполняем действие…" close={() => {}}>
          <div className="skeleton short" />
        </Modal>
      )}
      {!stack.length && notice}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
