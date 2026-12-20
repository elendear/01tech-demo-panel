import {
  useLanguage,
  useTranslate,
  LanguageProvider,
  LanguageSwitch,
} from "@/language";
import { deliverReplies, scheduleReply, templates } from "./playerReplies";
import {
  loadDesk,
  saveDesk,
  readPreference,
  savePreference,
  resetDemo,
  snapshotKey,
  type Sort,
  type Panel,
} from "./storage";
import { Checkbox } from "@/components/ui/checkbox";
import {
  GuideBar,
  GuidePanel,
  guideTitle,
  initialGuide,
  tasks,
  completeTask,
  completionMs,
  nextTask,
  type GuideAction,
} from "./guide";
import { Tabs } from "@base-ui/react/tabs";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { Hint, TooltipProvider } from "@/components/ui/tooltip";
import "./theme.css";
import { Button } from "@/components/ui/button";
import { Validation } from "@/components/ui/validation";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, ActionMenu } from "@/components/ui/dropdown";
import {
  Table as DataTable,
  TableBody,
  TableHeader,
  TableHead,
  TableCell,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Kbd } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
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
  money,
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
type Round = Data["rounds"][number];
const cents = (value: number) => Math.round(value * 100);
const difference = (r: Round) => (cents(r.win) - cents(r.paid)) / 100;
// Keep identifiers and formatted amounts aligned even when embedded in prose.
function referenceText(text: string) {
  return text
    .split(
      /((?:EXT-TX-|TX-|R-|P-|#|№)\d+|(?:€|SEK)\u00a0-?[\d\u00a0]+,\d{2}|\d+ FS)/g,
    )
    .map((part, i) =>
      i % 2 ? (
        <span className="identifier" key={i}>
          {part}
        </span>
      ) : (
        part
      ),
    );
}
function match(v: string, q = "", phone?: string) {
  const term = q.trim().toLowerCase();
  return v.toLowerCase().includes(term) ||
    (!!phone && /^\+?[\d\s]+$/.test(term) &&
      phone.replace(/\s/g, "").includes(term.replace(/\s/g, "")));
}

function parseAmount(value: string | number) {
  const raw = String(value).trim();
  if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d{1,2})?$/.test(raw))
    return NaN;
  return Number(raw.replace(/\s/g, "").replace(",", "."));
}

// Only compare editable fields. Ticket activity and balance updates are external.
function editorValues({ t, rid, type, wallet, value, reason, text, x, days }) {
  return JSON.stringify([t?.id, rid, type, wallet, String(value), reason, text, String(x), String(days)]);
}
function Tag({ value }) {
  const tr = useTranslate();
  return (
    <Badge
      variant="secondary"
      className={
        "tag " +
        ([
          "Самоисключение",
          "Заблокирован",
          "Эскалация",
          "Отклонена",
          "Не закрыт",
          "Требует Head",
        ].includes(value)
          ? "red"
          : [
                "Решён",
                "Одобрена",
                "Завершён",
                "Применена",
                "Выполнена",
                "Пройден",
                "Активен",
              ].includes(value)
            ? "green"
            : ["В работе", "В процессе"].includes(value)
              ? "orange"
              : value === "Отменён"
                ? "cancelled"
                : value === "Новый"
                  ? "blue"
                  : "neutral")
      }
    >
      {tr(value)}
    </Badge>
  );
}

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
  widths = undefined as number[] | undefined,
  values = undefined as Cell[][] | undefined,
  controlled = undefined as Sort | undefined,
  onSort = undefined as ((s: Sort) => void) | undefined,
  heads,
  amountColumn = -1,
  rows,
  open = null as null | ((i: number) => void),
  cursor = -1,
}) {
  const tr = useTranslate();
  const sortKey =
    "sort." + heads.filter((x: unknown) => typeof x === "string").join("|");
  const [local, updateLocal] = state<Sort>(() =>
    readPreference(sortKey, { column: -1, direction: 1 }),
  );
  function setLocal(next: Sort) {
    savePreference(sortKey, next);
    updateLocal(next);
  }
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
      <DataTable>
        {widths && (
          <colgroup>
            {widths.map((width, i) => (
              <col key={i} style={{ width: width + "%" }} />
            ))}
          </colgroup>
        )}
        <TableHeader>
          <TableRow>
            {heads.map((h, i) => (
              <TableHead
                key={i}
                scope="col"
                className={i === amountColumn ? "numeric" : undefined}
                aria-sort={
                  column === i
                    ? direction === 1
                      ? "ascending"
                      : "descending"
                    : undefined
                }
              >
                {typeof h === "string" ? (
                  <Button
                    variant="ghost"
                    className="sort flat"
                    title={tr("Сортировать по") + " " + tr(h)}
                    onClick={(e) => {
                      (onSort ?? setLocal)({
                        column: i,
                        direction: i === column && direction === 1 ? -1 : 1,
                      });
                      e.currentTarget.closest(".scroll")!.scrollTop = 0;
                    }}
                  >
                    {tr(h)}
                    {i === column ? (
                      direction === 1 ? (
                        <I.ChevronUp />
                      ) : (
                        <I.ChevronDown />
                      )
                    ) : (
                      <I.ChevronsUpDown />
                    )}
                  </Button>
                ) : (
                  h
                )}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {indices.map((i) => {
            const r = rows[i];
            return (
              <TableRow
                data-selected={Boolean(r[0]?.props?.checked)}
                key={i}
                tabIndex={open ? 0 : undefined}
                className={cursor === i ? "cursor" : ""}
                onKeyDown={(e) => {
                  if (
                    !e.nativeEvent.isComposing &&
                    e.nativeEvent.keyCode !== 229 &&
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
                  <TableCell
                    key={j}
                    className={
                      j === amountColumn
                        ? "numeric"
                        : typeof v === "number"
                          ? "identifier"
                          : undefined
                    }
                  >
                    {dateCell(typeof v === "string" ? tr(v) : v)}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </DataTable>
      {!rows.length && (
        <div className="empty" role="status">
          <I.SearchX />
          <b>{tr("Нет записей")}</b>
          <span>{tr("Проверьте запрос и фильтры.")}</span>
        </div>
      )}
    </div>
  );
}
function PlayerHeading({ player }: { player: Player }) {
  return (
    <h2 className="player-heading">
      <span>
        {player.name} <span className="player-id">{player.id}</span>
      </span>
      <span className="player-brand">{player.brand}</span>
    </h2>
  );
}
function Modal({
  children,
  title,
  close,
  requestDiscard = undefined as (() => void) | undefined,
  small = false,
  player = undefined as Player | undefined,
}) {
  const tr = useTranslate();
  const ref = useRef<HTMLDialogElement>(null);
  const backdropPress = useRef(false);
  const pending = title === "Выполняем действие…";
  async function dismiss() {
    const el = ref.current!;
    if (pending) return;
    if (requestDiscard) return requestDiscard();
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
      aria-label={tr(title)}
      className={small ? "small" : ""}
      data-instant={title === "Поиск" || title === guideTitle || pending}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onPointerDownCapture={(e) => {
        backdropPress.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (
          backdropPress.current &&
          e.target === e.currentTarget &&
          !e.currentTarget.dataset.closing
        )
          dismiss();
      }}
    >
      <ScrollArea className="modal-scroll">
        <div
          className="wrap"
          onKeyDownCapture={(e) => {
            if (ref.current?.dataset.closing && e.key !== "Escape")
              e.preventDefault();
          }}
        >
          <div className="row bar">
            {!pending && !small && (
              <Button
                variant="ghost"
                className="flat"
                onClick={dismiss}
                aria-label={tr("Назад")}
              >
                <I.ArrowLeft />
              </Button>
            )}
            {player ? <PlayerHeading player={player} /> : <h2>{tr(title)}</h2>}
            {!pending && (
              <Button
                variant="ghost"
                className="end flat"
                aria-label={tr("Закрыть")}
                onClick={dismiss}
              >
                <I.X />
              </Button>
            )}
          </div>
          {children}
        </div>
      </ScrollArea>
    </dialog>
  );
}
function ActionDialog({
  title,
  message,
  close,
  children,
}: {
  title: string;
  message: ReactNode;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <Modal small title={title} close={close}>
      <p className="confirm-body">{message}</p>
      <div className="row confirm-actions">{children}</div>
    </Modal>
  );
}
const slaRanges = [
  "Просрочено",
  "До 5 мин",
  "5–15 мин",
  "15–30 мин",
  "30–60 мин",
  "От 60 мин",
  "Без SLA",
];
function slaRange(t: Ticket, clock: number) {
  if (t.s === 4) return slaRanges[6];
  const seconds = t.sla - clock;
  return slaRanges[
    [0, 300, 900, 1800, 3600].filter((limit) => seconds >= limit).length
  ];
}
function dateCell(value: React.ReactNode) {
  if (
    typeof value !== "string" ||
    !/^\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}$/.test(value)
  )
    return typeof value === "string" ? referenceText(value) : value;
  const [day, hour] = value.split(" ");
  return (
    <time className="timestamp">
      {day}
      <small>{hour}</small>
    </time>
  );
}
const updates = [
  {
    icon: I.Timer,
    title: "Фильтр по SLA",
    body: "В очереди откройте «Фильтры» и выберите, сколько времени осталось до ответа. Просроченные тикеты можно показать отдельно.",
  },
  {
    icon: I.ListChecks,
    title: "Выбор нескольких тикетов",
    body: "Отметьте первый тикет, затем с зажатым Shift нажмите на флажок последнего. Чтобы снять выделение диапазона, повторите действие.",
  },
];
import { Login, isPhone, useDemoSession } from "./login";
function App() {
  const { signedIn, change } = useDemoSession();
  const [phone] = state(isPhone);
  const [manualTheme, theme] = state<boolean | null>(() =>
      readPreference("theme", null),
    ),
    [systemDark, setSystemDark] = state(
      () => matchMedia("(prefers-color-scheme: dark)").matches,
    ),
    dark = manualTheme ?? systemDark,
    toggle = () => {
      savePreference("theme", !dark);
      theme(!dark);
    };
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setSystemDark(media.matches);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return signedIn && !phone ? (
    <Desk dark={dark} toggle={toggle} logout={() => change(false)} />
  ) : (
    <Login dark={dark} toggle={toggle} phone={phone} enter={() => change(true)} />
  );
}
function Desk({
  dark,
  toggle,
  logout,
}: {
  dark: boolean;
  toggle: () => void;
  logout: () => void;
}) {
  const tr = useTranslate();
  const language = useLanguage();
  const [saved] = state(loadDesk);
  const [sectionsOpen, setSectionsOpen] = state(false);
  const [guide, setGuide] = state(saved?.guide ?? initialGuide);
  const [startedAt] = state(() => saved?.startedAt ?? Date.now());
  const elapsed = () =>
    Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
  const [storageFailed, setStorageFailed] = state(false);
  const [db, set] = state(() => saved?.db ?? seed()),
    [page, pg] = state(saved?.page ?? 0),
    [ticket, focus] = state<Ticket | null>(saved?.ticket ?? null),
    [role, roleTo] = state(saved?.role ?? 1),
    [brand, brandTo] = state(saved?.brand ?? ""),
    [palette, setPalette] = state<Record<string, string>>(
      saved?.palette ?? {
        "": "#ff681c",
        NordBet: "#64a6ff",
        LuckyFjord: "#36cba0",
      },
    ),
    color = palette[brand],
    [tab, tabTo] = state(saved?.tab ?? 0),
    [filters, F] = state<Record<string, string>>(saved?.filters ?? {}),
    [checked, setChecked] = state<number[]>(saved?.checked ?? []),
    [cursor, K] = state(saved?.cursor ?? -1),
    [stack, S] = state<Panel[]>(saved?.stack ?? []),
    [popup, P] = state(saved?.popup ?? ""),
    [query, Q] = state(saved?.query ?? ""),
    [toast, T] = state(""),
    [dismissedAt, dismissReply] = state(0),
    [busy, B] = state(false),
    [fail, Fail] = state(saved?.fail ?? false),
    [showTools, setTools] = state(saved?.showTools ?? false),
    [seen, setSeen] = state<number[]>(saved?.seen ?? []),
    [draft, D] = state<Record<string, string>>(saved?.draft ?? {}),
    [note, N] = state(saved?.note ?? false),
    [extra, E] = state(saved?.extra ?? false),
    [clock, tick] = state(elapsed),
    [confirm, ask] = state<{
      text: string;
      positive?: boolean;
      go: () => void;
    } | null>(null),
    [comment, H] = state(saved?.comment ?? ""),
    [form, U] = state<any>(saved?.form ?? {}),
    [discard, setDiscard] = state<{ leave: () => void } | null>(null),
    [period, Period] = state(saved?.period ?? ""),
    [status, Status] = state(saved?.status ?? ""),
    [updated, setUpdated] = state(() => saved?.updated ?? date().slice(-5)),
    [loading, L] = state(true);

  const retry = useRef<null | (() => void)>(null);
  function checkTask(action: GuideAction) {
    const task = tasks[guide.index];
    if (guide.view !== "active" || guide.completedAt || role !== task.role)
      return;
    if (task.matches(action)) {
      const completed = completeTask(guide);
      setGuide((current) => (current === guide ? completed : current));
    }
  }
  useEffect(() => {
    if (!guide.completedAt) return;
    // Reloading during the acknowledgement should not repeat the action.
    const remaining = Math.max(
      0,
      guide.completedAt + completionMs - Date.now(),
    );
    const timer = setTimeout(() => {
      const following = nextTask(guide);
      setGuide(following);
      if (following.view === "hidden" && !popup && !stack.length) P(guideTitle);
    }, remaining);
    return () => clearTimeout(timer);
  }, [guide, popup, stack]);
  useEffect(() => {
    const sync = () => tick(elapsed());
    const timer = setInterval(sync, 1000);
    document.addEventListener("visibilitychange", sync);
    const reset = (e: StorageEvent) => {
      if (e.key === snapshotKey && e.newValue === null) location.reload();
    };
    window.addEventListener("storage", reset);
    setTimeout(() => L(false), 380);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("storage", reset);
    };
  }, []);
  useEffect(() => {
    const delivered = deliverReplies(db, Date.now());
    const read = ticket?.unreadReplies?.[role];
    if (read) delete ticket.unreadReplies[role];
    if (delivered || read) set({ ...db });
    if (delivered) setUpdated(date().slice(-5));
  }, [clock, db, ticket, role]);
  useEffect(() => {
    if (toast && !retry.current) {
      const id = setTimeout(() => T(""), 3300);
      return () => clearTimeout(id);
    }
  }, [toast]);
  const [shift, setShift] = state(
    () =>
      saved?.shift ?? {
        seconds: staff.map(() => 0),
        since: elapsed(),
        paused: false,
      },
  );
  const worked =
    shift.seconds[role] + (shift.paused ? 0 : Math.max(0, clock - shift.since));
  const duration = [
    Math.floor(worked / 3600),
    Math.floor(worked / 60) % 60,
    worked % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  function checkpoint(paused: boolean) {
    const now = elapsed();
    const seconds = [...shift.seconds];
    if (!shift.paused) seconds[role] += Math.max(0, now - shift.since);
    setShift({ seconds, since: now, paused });
  }
  const activity = db.audit.filter((a) => a.actor === role);
  const resolved = new Set(
    activity
      .filter((a) => a.action === "Статус" && a.detail === "Решён")
      .map((a) => a.t.id),
  ).size;
  const replies = activity.filter((a) => a.action === "Ответ").length;
  function run(
    fn: () => void | string,
    msg = "Изменения сохранены",
    again = false,
  ) {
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
      const error = fn();
      if (error) {
        T(error);
        return;
      }
      setUpdated(date().slice(-5));
      set({ ...db });
      T(msg);
    }, 380);
  }
  const anchor = useRef<number | null>(saved?.anchor ?? null);
  function resetSelection() {
    anchor.current = null;
    setChecked([]);
  }
  function clear(keepExpanded = false) {
    F({});
    resetSelection();
    K(-1);
    if (!keepExpanded) E(false);
  }
  function home(i = 0) {
    setSectionsOpen(false);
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
    setSectionsOpen(false);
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
    resetSelection();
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
      resetSelection();
      K(-1);
    },
    pick = (k, options, label = "Все статусы") => (
      <Select
        key={k}
        name={k}
        searchable={[
          "Игра",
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
  const playerText = (p) => [p.id, p.name, p.email, p.phone].join(" ");
  const [sort, setSort] = state<Sort>(
    saved?.sort ?? { column: 9, direction: 1 },
  );
  React.useLayoutEffect(() => {
    setStorageFailed(
      !saveDesk({
        db,
        startedAt,
        guide,
        shift,
        anchor: anchor.current,
        page,
        ticket,
        role,
        brand,
        palette,
        tab,
        filters,
        checked,
        cursor,
        stack,
        popup,
        query,
        fail,
        showTools,
        seen,
        draft,
        note,
        extra,
        comment,
        form,
        period,
        status,
        updated,
        sort,
      }),
    );
  }, [
    db,
    startedAt,
    guide,
    shift,
    page,
    ticket,
    role,
    brand,
    palette,
    tab,
    filters,
    checked,
    cursor,
    stack,
    popup,
    query,
    fail,
    showTools,
    seen,
    draft,
    note,
    extra,
    comment,
    form,
    period,
    status,
    updated,
    sort,
  ]);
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
        match("#" + t.id + " " + tr(t.title) + " " + playerText(t.p), f.q, t.p.phone) &&
        ok("Статус", statuses[t.s]) &&
        ok("Приоритет", t.priority) &&
        ok("Категория", t.cat) &&
        ok("Исполнитель", staff[t.a] || "Не назначен") &&
        ok("SLA", slaRange(t, clock)) &&
        ok("VIP", t.p.vip ? "Только VIP" : "Без VIP"),
    )
    .sort((a, b) =>
      compare(
        ticketValues(a)[sort.column],
        ticketValues(b)[sort.column],
        sort.direction,
      ),
    );
  const visibleChecked = queue.filter((t) => checked.includes(t.id));
  const visibleIds = queue.map((t) => t.id).join(",");
  useEffect(() => {
    const ids = new Set(visibleIds.split(",").map(Number));
    setChecked((prev) =>
      prev.every((id) => ids.has(id)) ? prev : prev.filter((id) => ids.has(id)),
    );
    if (anchor.current !== null && !ids.has(anchor.current))
      anchor.current = null;
  }, [visibleIds]);
  function toggleRow(id: number, shift: boolean) {
    const from = shift ? queue.findIndex((t) => t.id === anchor.current) : -1;
    const to = queue.findIndex((t) => t.id === id);
    const range =
      from < 0
        ? [id]
        : queue
            .slice(Math.min(from, to), Math.max(from, to) + 1)
            .map((t) => t.id);
    if (from < 0) anchor.current = id;
    setChecked((prev) => {
      const next = new Set(prev),
        remove = next.has(id);
      for (const row of range)
        if (remove) next.delete(row);
        else next.add(row);
      return [...next];
    });
  }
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
      if (e.isComposing || e.keyCode === 229) return;
      if (
        (e.target as HTMLElement).closest?.(
          ".drop-popup, [aria-expanded='true']:is(.drop-trigger, .user)",
        )
      )
        return;
      if (shift.paused || busy || stack.length || popup || confirm) return;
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
  function record(
    t: Ticket,
    action: string,
    entry: string | { request: Request; description: string },
    kind = "system",
  ) {
    const operation = typeof entry === "string" ? null : entry.request;
    const detail = typeof entry === "string" ? entry : entry.description;
    const message = operation ? detail + " · " + amount(operation) : detail;
    t.updated = date();
    t.feed.push({
      who: kind === "system" ? "Система" : staff[role],
      kind,
      time: t.updated,
      text: kind === "system" ? action + " · " + message : message,
    });
    db.audit.unshift({
      t,
      actor: role,
      action,
      detail,
      operation,
      time: t.updated,
    });
    t.p.notes.unshift({ text: action + " · " + message, pinned: false });
  }
  function change(list: Ticket[], v: string, assign = false, bulk = false) {
    run(() => {
      const available = assign
        ? db.tickets.filter((t) => t.a < 0 && !t.p.blocked && t.s !== 4)
        : [];
      list.forEach((t) => {
        if (t.p.blocked) return;
        if (assign) t.a = staff.indexOf(v);
        else t.s = statuses.indexOf(v);
        record(t, assign ? "Исполнитель" : "Статус", v || "Не назначен");
      });
      if (assign)
        checkTask({
          kind: "assign",
          tickets: list,
          available,
          assignee: staff.indexOf(v),
          bulk,
        });
      resetSelection();
    });
  }
  function openAudit(entry: Data["audit"][number]) {
    checkTask({ kind: "audit", entry, audit: db.audit });
    visit(entry.t);
  }
  function sla(t: Ticket) {
    let n = t.sla - clock,
      a = Math.abs(n);
    return t.s === 4 ? (
      "—"
    ) : (
      <code
        className={n < 0 ? "danger" : n < t.slaDuration * 0.2 ? "warn" : "good"}
      >
        {n < 0 ? (
          "−"
        ) : n < t.slaDuration * 0.2 ? (
          <I.Timer aria-label={tr("Осталось менее 20% времени")} />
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
      <span>
        {p.name}
        <small>{p.id}</small>
      </span>
      {p.vip && (
        <I.Crown
          fill="currentColor"
          aria-label={tr(p.vip)}
          className="gold"
          size={13}
        />
      )}
    </span>
  );
  const count = requests.filter((r) => r.status === "Ожидает").length,
    unread = requests.filter((r) => r.owner === role && r.unread),
    unreadTickets = tickets
      .filter((t) => t !== ticket && t.unreadReplies?.[role])
      .sort(
        (a, b) =>
          b.unreadReplies[role].receivedAt - a.unreadReplies[role].receivedAt,
      ),
    notificationCount =
      unreadTickets.length +
      unread.length +
      (seen.includes(role) ? 0 : updates.length);
  const latest = unreadTickets[0];
  const receivedAt = latest?.unreadReplies[role].receivedAt;
  const showReply =
    receivedAt > dismissedAt && startedAt + clock * 1000 < receivedAt + 6000;

  function replyNotice(t: Ticket) {
    const message = t.feed[t.unreadReplies[role].index];
    return (
      <Button
        key={t.id}
        variant="ghost"
        className="flat reply-notice"
        onClick={() => visit(t)}
      >
        <span className="row">
          <strong>
            {tr("Новое сообщение от")} {t.p.name}
          </strong>
          <code className="end">#{t.id}</code>
        </span>
        <span className="muted">
          {language === "en" ? message.en : message.text}
        </span>
      </Button>
    );
  }
  function listing() {
    if (page === 0)
      return (
        <Table
          cursor={cursor}
          widths={[3.5, 6, 14, 11.5, 8, 11, 9, 10, 10, 8, 9]}
          controlled={sort}
          onSort={(next) => {
            setSort(next);
            K(-1);
          }}
          heads={[
            <Checkbox
              aria-label={tr("Выбрать все")}
              indeterminate={
                visibleChecked.length > 0 &&
                visibleChecked.length < queue.length
              }
              checked={!!queue.length && visibleChecked.length === queue.length}
              disabled={!queue.length}
              onCheckedChange={(selected) => {
                anchor.current = null;
                setChecked(selected ? queue.map((t) => t.id) : []);
              }}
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
            <Checkbox
              aria-label={tr("Выбрать") + " " + t.id}
              checked={checked.includes(t.id)}
              onClick={(e) => e.stopPropagation()}
              title={tr("Shift + клик — выбрать или снять выделение диапазона")}
              onCheckedChange={(_, details) =>
                toggleRow(t.id, (details.event as MouseEvent).shiftKey)
              }
            />,
            <code className="ticket-number">
              #{t.id}
              {t.unreadReplies?.[role] && (
                <span
                  className="unread-dot"
                  role="img"
                  aria-label={tr("Непрочитанное сообщение")}
                  title={tr("Непрочитанное сообщение")}
                />
              )}
            </code>,
            <b className={t.unreadReplies?.[role] ? "unread-title" : undefined}>
              {tr(t.title)}
            </b>,
            name(t.p),
            t.p.brand,
            t.cat,
            <span className={"priority p" + priorities.indexOf(t.priority)}>
              <i />
              {tr(t.priority)}
            </span>,
            <Tag value={statuses[t.s]} />,
            t.a < 0 ? (
              <em>{tr("Не назначен")}</em>
            ) : (
              <span className="person">{tr(staff[t.a])}</span>
            ),
            sla(t),
            t.updated,
          ])}
          open={(i) => visit(queue[i])}
        />
      );
    if (page === 1) {
      const list = people.filter(
        (p) =>
          match(playerText(p), f.q, p.phone) &&
          ok("KYC", p.kyc) &&
          ok("VIP", p.vip || "Без VIP"),
      );
      return (
        <Table
          amountColumn={6}
          widths={[17, 11, 12, 24, 8, 6, 9, 13]}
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
            <Hint text={tr(p.kyc)}>
              <span
                role="img"
                tabIndex={0}
                aria-label={tr(p.kyc)}
                className={
                  p.kyc === "Пройден" ? "kyc-icon good" : "kyc-icon warn"
                }
              >
                {p.kyc === "Пройден" ? <I.Check /> : <I.Eye />}
              </span>
            </Hint>,
            money(p.cash, p),
            <Tag value={p.blocked ? "Самоисключение" : "Активен"} />,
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
          ok("Сверка", difference(r) ? "Расхождение" : "Совпадает"),
      );
      return (
        <Table
          amountColumn={8}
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
            difference(r),
          ])}
          rows={list.map((r) => [
            r.id,
            name(r.p),
            r.p.brand,
            r.game,
            r.provider,
            r.time,
            <Tag value={r.status} />,
            <strong className="danger">{tr(r.anomaly)}</strong>,
            money(difference(r), r.p),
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
          r.amount >= (f.min ? parseAmount(f.min) : 0) &&
          r.amount <= (f.max ? parseAmount(f.max) : Infinity),
      );
      return (
        <Table
          amountColumn={3}
          widths={[5, 14, 14, 13, 13, 8, 10, 10, 13]}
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
              {tr(staff[r.owner])}
              <small>{tr(roles[r.owner])}</small>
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
        match(
          tr(l.detail) +
            (l.operation ? amount(l.operation) : "") +
            l.t.id +
            l.t.p.name,
          f.q,
        ) &&
        ok("Сотрудник", staff[l.actor]) &&
        ok("Действие", l.action),
    );
    const showAmount = logs.some((l) => l.operation);
    return (
      <Table
        amountColumn={showAmount ? 6 : -1}
        widths={
          showAmount
            ? [10, 12, 13, 16, 8, 19, 12, 10]
            : [10, 12, 13, 16, 8, 31, 10]
        }
        heads={[
          "Время",
          "Сотрудник",
          "Роль",
          "Действие",
          "Объект",
          "Детали",
          ...(showAmount ? ["Сумма"] : []),
          "Бренд",
        ]}
        values={list.map((l) => [
          l.time,
          staff[l.actor],
          roles[l.actor],
          l.action,
          l.t.id,
          l.detail,
          ...(showAmount ? [l.operation?.amount ?? null] : []),
          l.t.p.brand,
        ])}
        rows={list.map((l) => [
          l.time,
          staff[l.actor],
          roles[l.actor],
          l.action,
          "#" + l.t.id,
          <div className="detail">{referenceText(tr(l.detail))}</div>,
          ...(showAmount ? [l.operation ? amount(l.operation) : "—"] : []),
          l.t.p.brand,
        ])}
        open={(i) => openAudit(list[i])}
      />
    );
  }
  const label = (r: Request) =>
    r.status === "Ожидает" && role === 2 && r.amount > 1000
      ? "Требует Head"
      : r.status;
  const amount = (r: Request) =>
    r.type === "Фриспины" ? r.amount + " FS" : money(r.amount, r.t.p);
  const selected = visibleChecked.filter((t) => !t.p.blocked);
  const excluded = visibleChecked.length - selected.length;
  function listPage() {
    const hiddenFilters = page === 0 && !extra
      ? ["Исполнитель", "VIP", "SLA"].filter((key) => f[key])
      : [];
    const invalidBounds = page === 3
      ? ["min", "max"].filter((key) => f[key] && !Number.isFinite(parseAmount(f[key])))
      : [];
    return (
      <main
        key={page}
        className={
          ["tickets", "players", "rounds", "approvals", "", "audit"][page]
        }
      >
        <div className="row title">
          <h1>{tr(pages[page])}</h1>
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
            <span>
              {tr("Обновлено в")} {updated}
            </span>
            <Button
              variant="ghost"
              className="flat"
              aria-label={tr("Обновить")}
              onClick={() => {
                L(true);
                setTimeout(() => {
                  setUpdated(date().slice(-5));
                  L(false);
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
                  tabTo(i);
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
                placeholder={tr(
                  [
                    "Поиск по тикетам",
                    "Имя, ID, email или телефон",
                    "Раунд или игрок",
                    "Заявка, тикет или игрок",
                    "",
                    "Детали или тикет",
                  ][page],
                )}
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
                  onClick={() => E(!extra)}
                >
                  {tr("Фильтры")} <I.ChevronDown />
                </Button>
              </>
            ) : page === 1 ? (
              <>
                {pick("KYC", ["Пройден", "На проверке"], "Все статусы KYC")}
                {pick(
                  "VIP",
                  ["Gold", "Platinum", "Silver", "Без VIP"],
                  "Все уровни VIP",
                )}
              </>
            ) : page === 2 ? (
              <>
                {pick("Провайдер", providers, "Все провайдеры")}
                {pick("Игра", games, "Все игры")}
                {pick("Статус", [
                  "Завершён",
                  "В процессе",
                  "Не закрыт",
                  "Отменён",
                ])}
                {pick(
                  "Сверка",
                  ["Расхождение", "Совпадает"],
                  "Все результаты сверки",
                )}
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
                    inputMode="decimal"
                    className="amount-filter"
                    aria-invalid={invalidBounds.includes(k)}
                    aria-describedby={invalidBounds.includes(k) ? "amount-error" : undefined}
                    aria-label={tr(i ? "Сумма до" : "Сумма от")}
                    placeholder={tr(i ? "Сумма до" : "Сумма от")}
                    value={f[k] || ""}
                    onChange={(e) => filter(k, e.target.value)}
                  />
                ))}
              </>
            ) : (
              <>
                {pick(
                  "Сотрудник",
                  role >= 2 ? staff : [staff[role]],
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
            <p id="amount-error" role="alert" className="field-error filter-error">
              {tr("Проверьте сумму. Пример формата — 1 000,00.")}
            </p>
          )}
          <Toolbar open={extra || hiddenFilters.length > 0}>
            {hiddenFilters.length ? (
              <div className="row applied-filters">
                {hiddenFilters.map((key) => {
                  const label = (key === "VIP" ? "" : tr(key) + " · ") + tr(f[key]);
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
              {pick("VIP", ["Только VIP", "Без VIP"], "Все VIP-статусы")}
              {pick("SLA", slaRanges, "Все сроки SLA")}
              <Select
                label="Все бренды"
                value={brand}
                options={brands}
                on={switchBrand}
              />
            </div>
            )}
          </Toolbar>
          <Toolbar open={!!visibleChecked.length}>
            <div className="row tools">
              {tr("Выбрано")} {visibleChecked.length}
              {excluded > 0 && (
                <span className="muted" role="status">
                  {tr("Пропущено из-за самоисключения —")} {excluded}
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
                  {role >= 2 && (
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
              aria-label={tr("Загрузка данных")}
            />
          ) : (
            listing()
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
  function switchBrand(v) {
    retry.current = null;
    T("");
    brandTo(v);
    clear(true);
    focus(null);
  }

  function start(p: Player, r?: Data["rounds"][number], bonus = false) {
    const choices = tickets.filter((t) => t.p === p);
    if (p.blocked || !choices.length) return;
    const context = ticket?.p === p ? ticket : undefined;
    const initial = {
      p,
      choices,
      chooseTicket: !context && choices.length > 1,
      t: context ?? (choices.length === 1 ? choices[0] : undefined),
      rid: r?.id || "",
      value: r ? difference(r) : "",
      type: bonus ? "Бонусные деньги" : "Начисление",
      wallet: bonus ? "bonus" : "cash",
      reason: r ? "Ошибка выплаты" : "",
      text: r ? tr("Выигрыш не зачислен по раунду") + " " + r.id + "." : "",
      x: 10,
      days: 7,
      bonus,
    };
    U({ ...initial, original: editorValues(initial) });
    push(bonus ? "Выдать бонус" : "Корректировка", p);
  }
  function actions(p: Player) {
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
  function summary(p: Player) {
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
          actions(p)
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
  function workspace(t: Ticket) {
    const p = t.p,
      i = order.indexOf(t),
      key = role + ":" + (t.id * 2 + Number(note)),
      text = draft[key] || "",
      write = (v: string) => D((prev) => ({ ...prev, [key]: v })),
      rs = rounds.filter((r) => r.p === p),
      tx = db.tx.filter((x) => x.p === p);
    function submitDraft() {
      if (!text.trim()) return;
      run(() => {
        record(t, note ? "Заметка" : "Ответ", text, note ? "note" : "reply");
        if (!note) {
          scheduleReply(db, t, text, role);
          checkTask({ kind: "reply", ticket: t });
        }
        write("");
      });
    }
    const block = (n, body) => (
      <section>
        <Button
          variant="ghost"
          className="flat full"
          onClick={() => push("Игрок", p, n)}
        >
          {tr(
            n === 4
              ? "Ограничения"
              : n === 5
                ? "Связанные тикеты"
                : sections[n],
          )}
        </Button>
        {body}
      </section>
    );
    return (
      <div role="main" className="workspace" key={t.id}>
        <article>
          <section>
            <div className="row">
              <Button
                variant="ghost"
                className="flat"
                onClick={() => {
                  returnTo.current = t.id;
                  focus(null);
                }}
              >
                {tr("Очередь")}
              </Button>
              <code>#{t.id}</code>
              <Button
                variant="ghost"
                className="end flat"
                aria-label={tr("Предыдущий")}
                disabled={!i}
                onClick={() => visit(order[i - 1])}
              >
                <I.ChevronLeft />
              </Button>
              <Button
                variant="ghost"
                className="flat"
                aria-label={tr("Следующий")}
                disabled={i === order.length - 1}
                onClick={() => visit(order[i + 1])}
              >
                <I.ChevronRight />
              </Button>
            </div>
            <h1 tabIndex={-1}>{tr(t.title)}</h1>
            <div className="row wraprow">
              {p.blocked ? (
                <Tag value={statuses[t.s]} />
              ) : (
                <Select
                  options={statuses}
                  name="Статус тикета"
                  positiveOption="Решён"
                  value={statuses[t.s]}
                  on={(v) => change([t], v)}
                />
              )}
              <span className={"priority p" + priorities.indexOf(t.priority)}>
                <i />
                {tr(t.priority)}
              </span>
              <span>{tr(t.cat)}</span>
              {role >= 2 && !p.blocked ? (
                <Select
                  options={staff}
                  searchable
                  name="Исполнитель"
                  label="Не назначен"
                  value={staff[t.a]}
                  on={(v) => change([t], v, true)}
                />
              ) : (
                <>
                  <span className="person">
                    <I.UserRound />
                    {tr(staff[t.a] || "Не назначен")}
                  </span>
                  {!p.blocked && role !== t.a && (
                    <Button
                      variant="outline"
                      onClick={() => change([t], staff[role], true)}
                    >
                      {tr("На себя")}
                    </Button>
                  )}
                </>
              )}{" "}
              <span className="person">SLA {sla(t)}</span>
            </div>
          </section>
          <div
            className="feed"
            role="log"
            aria-label={tr("Переписка")}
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
                  <b>{tr(m.who)}</b>
                  {m.kind === "note" && tr("Внутренняя заметка")}
                  <time>{m.time}</time>
                </div>
                {(m.kind === "player" || m.kind === "system"
                  ? language === "en" && m.en
                    ? m.en
                    : tr(m.text)
                  : m.text
                )
                  .split(/(R-\d+|TX-\d+|№\d+)/)
                  .map((part, k) => {
                    let item =
                      rs.find((r) => r.id === part) ||
                      tx.find((x) => x.id === part) ||
                      requests.find((x) => "№" + x.id === part);
                    return item ? (
                      <Button
                        variant="link"
                        className="link identifier"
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
                      </Button>
                    ) : (
                      referenceText(part)
                    );
                  })}
              </div>
            ))}
            {!!t.pendingReplies?.length && (
              <span className="muted typing">
                {p.name} {tr("печатает…")}
              </span>
            )}
          </div>
          <section>
            <div className="row">
              {["Ответ игроку", "Внутренняя заметка"].map((x, i) => (
                <Button
                  variant="ghost"
                  key={x}
                  aria-pressed={+note === i}
                  className={+note === i ? "chosen" : "flat"}
                  onClick={() => N(!!i)}
                >
                  {tr(x)}
                </Button>
              ))}
            </div>
            <Validation
              key={key}
              errors={{
                draft:
                  !text.trim() &&
                  (note ? "Введите текст заметки." : "Напишите ответ игроку."),
              }}
            >
              {({ field, message, validate }) => (
                <>
                  <Textarea
                    {...field("draft")}
                    aria-label={tr(
                      note ? "Внутренняя заметка" : "Ответ игроку",
                    )}
                    className={note ? "note" : ""}
                    value={text}
                    placeholder={tr(
                      note
                        ? "Видно только сотрудникам"
                        : "Enter — отправить, Shift+Enter — новая строка",
                    )}
                    onChange={(e) => write(e.target.value)}
                    onKeyDown={(e) => {
                      if (
                        note ||
                        e.key !== "Enter" ||
                        e.shiftKey ||
                        e.ctrlKey ||
                        e.altKey ||
                        e.metaKey ||
                        e.nativeEvent.isComposing ||
                        e.nativeEvent.keyCode === 229
                      )
                        return;
                      e.preventDefault();
                      if (!e.repeat && !busy && validate()) submitDraft();
                    }}
                  />
                  {message("draft")}
                  <div className="row">
                    <ActionMenu
                      label="Шаблоны"
                      options={templates}
                      on={(v) => write(text + tr(v))}
                    />
                    <ActionMenu
                      label="Добавить ссылку"
                      options={[...rs, ...tx].map((x) => x.id)}
                      on={(v) => write(text + " " + v + " ")}
                    />
                    <Button
                      variant="default"
                      className={note ? "primary positive end" : "primary end"}
                      disabled={busy}
                      onClick={() => {
                        if (validate()) submitDraft();
                      }}
                    >
                      {tr(note ? "Сохранить" : "Отправить")}
                    </Button>
                  </div>
                </>
              )}
            </Validation>
          </section>
        </article>
        <aside>
          <section>
            <PlayerHeading player={p} />
            {summary(p)}
            <Button
              variant="link"
              className="link"
              onClick={() => push("Игрок", p)}
            >
              {tr("Открыть полную карточку")}
            </Button>
          </section>
          {block(
            4,
            tr(
              p.blocked ? "Самоисключение" : "Лимит депозита · € 2 000 / месяц",
            ),
          )}
          {block(
            2,
            rs.slice(0, 5).map((r) => (
              <Button
                variant="ghost"
                title={tr(r.anomaly || r.status)}
                className={"flat full " + (r.anomaly ? "danger" : "")}
                key={r.id}
                onClick={() => push("Раунд", r)}
              >
                {r.anomaly && (
                  <>
                    <I.TriangleAlert />
                    <span className="sr">{tr(r.anomaly)}</span>
                  </>
                )}
                <span>
                  <span className="identifier">{r.id}</span> · {r.game}
                </span>
                <code className="end">{money(r.bet, p)}</code>
              </Button>
            )),
          )}
          {block(
            1,
            tx.slice(0, 5).map((x) => (
              <Button
                variant="ghost"
                key={x.id}
                className="flat full"
                onClick={() => push("Транзакция", x)}
              >
                <span>
                  <span className="identifier">{x.id}</span> · {tr(x.type)}
                </span>
                <code className="end">{money(x.sum, p)}</code>
              </Button>
            )),
          )}
          {block(
            5,
            tickets
              .filter((x) => x.p === p && x !== t)
              .map((x) => (
                <Button
                  variant="link"
                  key={x.id}
                  className="link"
                  onClick={() => visit(x)}
                >
                  <span>
                    <span className="identifier">#{x.id}</span> {tr(x.title)}
                  </span>
                </Button>
              )),
          )}
          {block(
            6,
            p.notes.some((x) => x.pinned) ? (
              p.notes
                .filter((x) => x.pinned)
                .map((x, i) => (
                  <p className="pinned-note" key={i}>
                    <I.Pin aria-label={tr("Закреплено")} />
                    <span>{referenceText(tr(x.text))}</span>
                  </p>
                ))
            ) : (
              <span className="muted">{tr("Нет закреплённых заметок")}</span>
            ),
          )}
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
    const showAmount =
      n === 1 || n === 3 || (n === 7 && data.some((x) => x.operation));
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
      <Tabs.Root
        value={n}
        onValueChange={(i) => {
          Period("");
          Status("");
          S(stack.map((x) => (x.item === p ? { ...x, tab: Number(i) } : x)));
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
              {summary(p)}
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
                  title={tr(
                    x.pinned ? "Открепить заметку" : "Закрепить заметку",
                  )}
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
                  on={Period}
                  options={["1", "7"]}
                  labels={{ "1": "За сутки", "7": "За неделю" }}
                />
                <Select
                  label={n === 7 ? "Все действия" : "Все статусы"}
                  value={status}
                  options={[...new Set(data.map(get))]}
                  on={Status}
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
  function existing(id: string) {
    if (!id) return;
    const round = rounds.find((x) => x.id === id);
    return requests.find(
      (x) =>
        x.rid === id &&
        (x.status === "Ожидает" ||
          (round && !difference(round) && x.status !== "Отклонена")),
    );
  }
  function reconcile(r: Round) {
    return (
      <p className={difference(r) ? "alert" : "note msg"}>
        {tr("Провайдер ·")} <code>{money(r.win, r.p)}</code>　{tr("Кошелёк ·")}{" "}
        <code>{money(r.paid, r.p)}</code>
        <br />
        {tr("Расхождение")} <code>{money(difference(r), r.p)}</code>
      </p>
    );
  }
  function round(r: Data["rounds"][number]) {
    const { p } = r,
      req = existing(r.id),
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
        {reconcile(r)}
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
  function operationError(
    p: Player,
    type: string,
    wallet: string,
    amount: number,
    rid: string,
  ) {
    if (p.blocked) return "Самоисключение. Финансовые операции запрещены.";
    const balance = wallet === "cash" ? p.cash : p.bonus;
    if (type === "Списание" && cents(balance) < cents(amount))
      return (
        tr("Недостаточно средств. Доступно") + " " + money(balance, p) + "."
      );
    if (!rid) return "";
    const rd = rounds.find((x) => x.id === rid && x.p === p);
    if (!rd || difference(rd) <= 0) return "Нет расхождения по раунду.";
    if (wallet !== "cash" || type !== "Начисление")
      return "Для выплаты по раунду выберите начисление на реальный кошелёк. Для другой операции уберите привязку к раунду.";
    if (amount > difference(rd))
      return (
        tr("Остаток к выплате по раунду —") +
        " " +
        money(difference(rd), p) +
        "."
      );
    return "";
  }
  function apply(r: Request) {
    const p = r.t.p;
    const error = operationError(p, r.type, r.wallet, r.amount, r.rid);
    if (error) return error;
    r.appliedAt = date();
    if (r.type !== "Фриспины") {
      const key = r.wallet === "cash" ? "cash" : "bonus",
        sum = r.type === "Списание" ? -r.amount : r.amount;
      p[key] = (cents(p[key]) + cents(sum)) / 100;
      db.tx.unshift({
        p,
        id: "TX-" + (95000 + db.tx.length),
        sum,
        type: r.type,
        time: r.appliedAt,
        method: key === "cash" ? "Реальный" : "Бонусный",
        status: "Выполнена",
      });
      const rd = rounds.find((x) => x.id === r.rid);
      if (rd && key === "cash") {
        rd.paid = (cents(rd.paid) + cents(sum)) / 100;
        if (!difference(rd)) {
          rd.anomaly = "";
          rd.status = "Завершён";
        } else rd.anomaly = "Частичная выплата";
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
    const approvalError =
      why || operationError(r.t.p, r.type, r.wallet, r.amount, r.rid);
    const decide = (yes: boolean) =>
      ask({
        positive: yes,
        text:
          tr(yes ? "Одобрить" : "Отклонить") +
          " " +
          tr("заявку №") +
          r.id +
          " · " +
          r.t.p.name +
          " · " +
          tr(r.type) +
          " " +
          amount(r) +
          "?",
        go: () =>
          run(
            () => {
              if (r.status !== "Ожидает") return "Заявка уже обработана";
              if (why) return why;
              if (!yes && !comment.trim()) return "Укажите причину отклонения";
              if (yes) {
                const error = apply(r);
                if (error) return error;
              }
              r.status = yes ? "Одобрена" : "Отклонена";
              r.decision = staff[role] + " · " + comment;
              r.unread = true;
              record(r.t, yes ? "Заявка одобрена" : "Заявка отклонена", {
                request: r,
                description: "№" + r.id + (comment ? " · " + comment : ""),
              });
              checkTask({ kind: yes ? "approve" : "reject", request: r });
              S([]);
            },
            "Заявка №" + r.id + " обработана",
          ),
      });
    return (
      <>
        <h2>
          <span className="identifier">№{r.id}</span> · {tr(r.type)} ·{" "}
          <span className="identifier">{amount(r)}</span>
        </h2>
        <Tag value={label(r)} />
        <p>
          {r.t.p.name} · {r.t.p.brand} · {r.time}
        </p>
        <p>
          {tr(r.wallet === "cash" ? "Реальный" : "Бонусный")} {tr("кошелёк")}
        </p>
        <p>
          {tr(staff[r.owner])} · {tr(roles[r.owner])}
        </p>
        <p>
          {tr(r.reason)} {tr(r.terms)}
        </p>
        <Button variant="link" className="link" onClick={() => visit(r.t)}>
          <span>
            {tr("Тикет")} <span className="identifier">#{r.t.id}</span> ·{" "}
            {tr(r.t.title)}
          </span>
        </Button>
        {rd && (
          <>
            <Button
              variant="link"
              className="link round-ref"
              onClick={() => push("Раунд", rd)}
            >
              <span className="identifier">{rd.id}</span>
            </Button>
            {reconcile(rd)}
          </>
        )}
        {r.status === "Ожидает" ? (
          <Validation
            key={r.id}
            errors={{
              comment: !comment.trim() && "Укажите причину отклонения",
            }}
          >
            {({ field, message, validate }) => (
              <>
                <label className="decision">
                  {tr("Комментарий · обязателен при отклонении")}
                  <Textarea
                    {...field("comment")}
                    disabled={!!why}
                    placeholder={tr("Объясните решение")}
                    value={comment}
                    onChange={(e) => H(e.target.value)}
                  />
                  {message("comment")}
                </label>
                {approvalError && (
                  <Alert variant="destructive" className="alert">
                    {tr(approvalError)}
                  </Alert>
                )}
                <div className="row">
                  <Button
                    variant="default"
                    title={tr(approvalError)}
                    className="primary positive"
                    disabled={!!approvalError}
                    onClick={() => decide(true)}
                  >
                    {tr("Одобрить")}
                  </Button>
                  <Button
                    variant="outline"
                    title={tr(why)}
                    disabled={!!why}
                    onClick={() => {
                      if (validate()) decide(false);
                    }}
                  >
                    {tr("Отклонить")}
                  </Button>
                </div>
              </>
            )}
          </Validation>
        ) : (
          <p>{tr(r.decision)}</p>
        )}
      </>
    );
  }

  const edited = form.original ? editorValues(form) !== form.original :
    Boolean(form.text || form.value || form.reason || form.rid);
  function editor() {
    const { t, type, value, wallet, rid, reason, text, x, days, bonus } = form,
      p: Player = form.p,
      choices: Ticket[] = form.choices,
      n = parseAmount(value),
      fs = type === "Фриспины",
      before = wallet === "cash" ? p.cash : p.bonus,
      after =
        (cents(before) +
          (fs ? 0 : type === "Списание" ? -cents(n) : cents(n))) /
        100,
      validSum =
        n > 0 &&
        n <= 1e9 &&
        (!fs || Number.isInteger(n)),
      direct = role > 0 && n <= [0, 100, 1000, Infinity][role],
      cta = direct ? "Применить" : "Отправить на апрув",
      dup = existing(rid),
      roundError = dup
        ? "Корректировка по раунду уже существует"
        : rid && operationError(p, type, wallet, 0, rid),
      error =
        !roundError && validSum ? operationError(p, type, wallet, n, rid) : "",
      terms = bonus ? "x" + x + " · " + days + " дн." : "";
    const update = (k, v) => U({ ...form, [k]: v });
    const errors = {
      ticket: !t && "Выберите тикет игрока",
      round: roundError,
      amount: validSum
        ? error
        : !String(value).trim()
          ? fs
            ? "Укажите количество фриспинов."
            : "Введите сумму."
          : fs
            ? "Введите целое число от 1 до 1 000 000 000."
            : /\s/.test(String(value).trim()) && !Number.isFinite(n)
              ? "Разделяйте тысячи по три цифры, например 1 000,00."
              : "Введите сумму от 0,01 до 1 000 000 000 с точностью до сотых.",
      wager:
        bonus &&
        (x === "" || !Number.isFinite(+x) || x < 0) &&
        "Укажите множитель отыгрыша от 0.",
      days:
        bonus &&
        (!Number.isSafeInteger(+days) || days < 1) &&
        "Укажите целое число дней от 1.",
      reason: !reason && "Выберите причину",
      comment:
        !bonus &&
        text.trim().length < 20 &&
        "Введите комментарий от 20 символов.",
    };
    const positive = direct && type !== "Списание";
    const submit = () =>
      ask({
        positive,
        text:
          tr(cta) +
          " · " +
          tr(type) +
          " " +
          (fs ? n + " FS" : money(n, p)) +
          " · " +
          p.name +
          " · " +
          tr(wallet === "cash" ? "Реальный" : "Бонусный") +
          " " +
          tr("кошелёк · #") +
          t.id +
          (terms ? " " + tr(terms) : "") +
          "?",
        go: () =>
          run(
            () => {
              if (!t || t.p !== p) return "Выберите тикет игрока";
              if (existing(rid))
                return "Корректировка по раунду уже существует";
              const invalidOperation = operationError(p, type, wallet, n, rid);
              if (invalidOperation) return invalidOperation;
              const r: Request = {
                id: db.requests[0].id + 1,
                t,
                amount: n,
                owner: role,
                type,
                wallet,
                reason: [reason, text.trim()].filter(Boolean).join(" · "),
                rid,
                time: date(),
                status: direct ? "Применена" : "Ожидает",
                appliedAt: "",
                decision: "",
                terms,
                unread: false,
              };
              if (direct) {
                const failure = apply(r);
                if (failure) return failure;
              }
              db.requests.unshift(r);
              record(t, direct ? "Операция выполнена" : "Отправлено на апрув", {
                request: r,
                description: "№" + r.id + " · " + type + " · " + r.reason,
              });
              if (!direct) checkTask({ kind: "submit", request: r });
              S([]);
            },
            direct ? "Операция выполнена" : "Заявка отправлена на апрув",
          ),
      });
    return (
      <Validation errors={errors}>
        {({ field, message, validate }) => (
          <form
            className="form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (!busy && !p.blocked && validate()) submit();
            }}
          >
            <h2>
              {p.name} ·{" "}
              <span className="identifier">
                {form.chooseTicket ? p.id : "#" + t.id}
              </span>
            </h2>
            {form.chooseTicket && (
              <label>
                {tr("Тикет")}
                <Select
                  {...field("ticket")}
                  name="Тикет"
                  label="Выберите обращение"
                  value={t ? String(t.id) : ""}
                  options={choices.map((x) => String(x.id))}
                  labels={Object.fromEntries(
                    choices.map((x) => [
                      x.id,
                      "#" + x.id + " · " + tr(x.title),
                    ]),
                  )}
                  on={(id) =>
                    update(
                      "t",
                      choices.find((x) => x.id === Number(id)),
                    )
                  }
                />
                {message("ticket")}
              </label>
            )}
            <div className="fields">
              <label>
                {tr(bonus ? "Тип бонуса" : "Направление")}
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
                    {tr("Кошелёк")}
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
                    {tr("Раунд")}
                    <Select
                      {...field("round")}
                      searchable
                      name="Раунд"
                      label="Без привязки к раунду"
                      options={rounds.filter((r) => r.p === p).map((r) => r.id)}
                      value={rid}
                      on={(v) => update("rid", v)}
                    />
                    {message("round")}
                  </label>
                </>
              )}
              <label>
                {fs ? tr("Количество фриспинов") : tr("Сумма,") + " " + p.unit}
                <Input
                  {...field("amount")}
                  inputMode={fs ? "numeric" : "decimal"}
                  placeholder={tr(fs ? "Например, 20" : "0,00")}
                  value={value}
                  onChange={(e) => update("value", e.target.value)}
                />
                {message("amount")}
              </label>
              {dup && (
                <Button
                  type="button"
                  variant="link"
                  className="link"
                  onClick={() => {
                    const leave = () => push("Заявка", dup);
                    if (edited && stack.length > 1) setDiscard({ leave });
                    else leave();
                  }}
                >
                  {tr("Уже есть корректировка №")}
                  {dup.id}
                </Button>
              )}
            </div>
            {bonus && (
              <div className="row">
                <label>
                  {tr("Множитель отыгрыша, x")}
                  <Input
                    {...field("wager")}
                    type="number"
                    value={x}
                    onChange={(e) => update("x", e.target.value)}
                  />
                  {message("wager")}
                </label>
                <label>
                  {tr("Срок, дней")}
                  <Input
                    {...field("days")}
                    type="number"
                    value={days}
                    onChange={(e) => update("days", e.target.value)}
                  />
                  {message("days")}
                </label>
              </div>
            )}
            <label>
              {tr("Причина")}
              <Select
                {...field("reason")}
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
              {message("reason")}
            </label>
            <label>
              {tr("Комментарий")}{" "}
              {tr(bonus ? "(необязательно)" : "· минимум 20 символов")}
              <Textarea
                {...field("comment")}
                value={text}
                placeholder={tr(
                  bonus ? "Комментарий" : "Комментарий от 20 символов",
                )}
                onChange={(e) => update("text", e.target.value)}
              />
              {message("comment")}
            </label>
            {!bonus && text.trim().length < 20 && (
              <small>
                {tr("Осталось ввести символов —")} {20 - text.trim().length}
              </small>
            )}
            <div className="preview" aria-live="polite">
              <b>
                {tr(wallet === "cash" ? "Реальный" : "Бонусный")}{" "}
                {tr("баланс ·")}{" "}
                <span className="identifier">
                  {money(before, p)}
                  {validSum &&
                    !fs &&
                    !error &&
                    !roundError &&
                    " → " + money(after, p)}
                </span>
              </b>
              {error && !field("amount")["aria-invalid"] && (
                <span className="danger" role="alert">
                  {tr(error)}
                </span>
              )}
              {fs && tr("Для расчёта порога 1 FS = € 1")}
              <p>
                {!validSum
                  ? tr(
                      fs
                        ? "Укажите количество фриспинов, чтобы узнать, нужно ли согласование."
                        : "Укажите сумму, чтобы узнать, нужно ли согласование.",
                    )
                  : error || roundError
                    ? ""
                    : direct
                      ? tr("Будет применено сразу")
                      : tr("Требуется согласование ·") +
                        " " +
                        (n > 1000 ? "Head" : tr("Тимлид"))}
              </p>
            </div>
            <Button
              variant="default"
              className={positive ? "primary positive" : "primary"}
              type="submit"
            >
              {tr(cta)}
            </Button>
          </form>
        )}
      </Validation>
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
              <span className="identifier">{x.id}</span> · {tr(x.type)}
            </h2>
            <code>{money(x.sum, x.p)}</code> · {tr(x.method)} ·{" "}
            <code>EXT-{x.id}</code>
            <h3>{tr("Хронология")}</h3>
            <p>
              {x.time} {tr("· Создана")}
            </p>
            {x.time} · <Tag value={x.status} />
          </>
        );
      default:
        return editor();
    }
  }
  const [resultLimit, setResultLimit] = state(6);
  React.useLayoutEffect(() => {
    if (popup !== "Поиск") return;
    const resize = () => {
      // Reserve the header and input, then allow two lines per result.
      const rows = Math.floor((window.innerHeight * 0.8 - 180) / (window.innerWidth < 460 ? 86 : 62));
      setResultLimit(Math.max(1, Math.min(6, rows)));
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [popup]);
  const searchItems: {
    title: string;
    phone?: string;
    detail?: string;
    go: () => void;
  }[] = popup !== "Поиск" ? [] : [
    ...tickets.map((t) => ({
      title: "#" + t.id + " " + tr(t.title),
      go: () => visit(t),
    })),
    ...people.map((p) => ({
      title: playerText(p),
      phone: p.phone,
      go: () => push("Игрок", p),
    })),
    ...rounds.map((r) => ({
      title: r.id + " " + r.game,
      detail: r.p.name + " · " + r.time,
      go: () => push("Раунд", r),
    })),
    ...db.tx
      .filter((x) => visible(x.p))
      .map((x) => ({
        title: x.id + " " + tr(x.type),
        go: () => push("Транзакция", x),
      })),
  ];
  const results = searchItems.filter((x) => match(x.title, query, x.phone));
  const notice = toast && (
    <div role="status" className="toast" data-timed={!retry.current}>
      {tr(toast)}
      {retry.current && (
        <Button variant="outline" onClick={() => retry.current?.()}>
          {tr("Повторить")}
        </Button>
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
      className={dark ? "app dark" : "app"}
      style={{ "--brand": color } as React.CSSProperties}
    >
      <Button
        className="sections-toggle flat"
        variant="ghost"
        aria-controls="sections"
        aria-expanded={sectionsOpen}
        onClick={() => setSectionsOpen(!sectionsOpen)}
      >
        {tr("Разделы")} <I.ChevronDown aria-hidden />
      </Button>
      <nav id="sections" aria-label={tr("Разделы")}>
        <div className="logo">
          <svg
            width="32"
            height="32"
            viewBox="0 0 32 32"
            aria-hidden="true"
            fill="var(--brand)"
          >
            {brand === brands[1] ? (
              <path d="M1 22 12 3l6 10 5-7 9 16H1Zm1 3h28l-5 5H7Z" />
            ) : brand ? (
              <path
                d="M16 1 30 6v11q-2 9-14 14Q4 26 2 17V6Z M9 22h4V14l6 8h4V9h-4v8l-6-8H9Z"
                fillRule="evenodd"
              />
            ) : (
              <path d="M3 3h11v11H3zM18 3h11v11H18zM3 18h11v11H3zM18 18h11v11H18z" />
            )}
          </svg>
          <strong>{brand || "All brands"}</strong>
        </div>
        {[0, 1, 2, 3, 5, 4].map((i) => {
          const x = pages[i];
          return (
            <Button
              variant="outline"
              key={x}
              title={tr(i === 3 && role < 2 ? "Доступно тимлиду и Head" : x)}
              data-upcoming={i === 4}
              aria-current={page === i ? "page" : undefined}
              disabled={i === 4 || (i === 3 && role < 2)}
              onClick={() => home(i)}
              className={page === i ? "current" : ""}
            >
              <span>{tr(x)}</span>
              {(i === 0 || i === 3 || i === 4) && (
                <b>
                  {i === 0 ? tickets.length : i === 3 ? count : tr("Скоро")}
                </b>
              )}
            </Button>
          );
        })}
        <Button variant="ghost" className="flat" onClick={() => P(guideTitle)}>
          {tr(guideTitle)}
          <b>
            {guide.done.length}/{tasks.length}
          </b>
        </Button>
        <section className="shift" aria-label={tr("Моя смена")}>
          <div className="shift-header">
            <div>
              {tr("Моя смена")}
              <time>{duration}</time>
            </div>
            <Button
              variant="ghost"
              size="icon"
              title={tr("Поставить на паузу")}
              aria-label={tr("Поставить на паузу")}
              onClick={() => checkpoint(true)}
            >
              <I.Pause fill="currentColor" aria-hidden="true" />
            </Button>
          </div>
          <div>
            {tr("Решено тикетов")}
            <strong>{resolved}</strong>
          </div>
          <div>
            {tr("Ответов игрокам")}
            <strong>{replies}</strong>
          </div>
        </section>
      </nav>
      <div className="body">
        {storageFailed && (
          <div role="alert" className="alert">
            {tr(
              "Браузер не смог сохранить изменения. Проверьте доступ к локальному хранилищу и свободное место.",
            )}
          </div>
        )}
        <header className="row">
          <I.Layers />
          <Select
            label="Все бренды"
            value={brand}
            options={brands}
            on={switchBrand}
          />
          <Button
            variant="outline"
            className="global"
            title={tr("Глобальный поиск")}
            aria-keyshortcuts="Control+k Meta+k"
            onClick={lookup}
          >
            <I.Search className="compact-icon" />
            <span>{tr("Глобальный поиск")}</span>
            <Kbd aria-hidden="true" className="end">
              Ctrl K
            </Kbd>
          </Button>
          <LanguageSwitch />
          <ThemeButton dark={dark} toggle={toggle} />
          <Button
            variant="ghost"
            className="flat"
            aria-label={
              notificationCount
                ? tr("Уведомления · новых") + " " + notificationCount
                : tr("Уведомления")
            }
            title={tr("Новых уведомлений —") + " " + notificationCount}
            onClick={() => {
              if (!seen.includes(role)) setSeen([...seen, role]);
              P("Уведомления");
            }}
          >
            <I.Bell />
            {notificationCount > 0 && (
              <span className="notice-count">{notificationCount}</span>
            )}
          </Button>
          <div className="row reset-tools">
            <Button
              variant="ghost"
              className="flat"
              aria-label={tr("Сбросить демо")}
              title={tr("Сбросить демо")}
              onClick={() =>
                ask({
                  text: "Сбросить демо и удалить изменения?",
                  go: resetDemo,
                })
              }
            >
              <I.RotateCcw className="compact-icon" />
              <span>{tr("Сбросить демо")}</span>
            </Button>
            <Button
              className="flat"
              variant="ghost"
              title={tr("Параметры демо")}
              aria-label={tr("Параметры демо")}
              aria-expanded={showTools}
              aria-controls="demo-tools"
              onClick={() => setTools(!showTools)}
            >
              <I.ChevronDown />
            </Button>
          </div>
          <Separator orientation="vertical" className="profile-rule" />
          <ActionMenu
            label="Роль"
            onLogout={logout}
            options={roles}
            value={roles[role]}
            on={(v) => {
              const i = roles.indexOf(v);
              retry.current = null;
              T("");
              checkpoint(false);
              roleTo(i);
              clear();
              if (page === 3 && i < 2) home();
            }}
          >
            <div>
              {tr(staff[role])}
              <small>{tr(roles[role])}</small>
            </div>
          </ActionMenu>
        </header>
        {showTools && (
          <div
            className="row demo-tools"
            id="demo-tools"
            role="region"
            aria-label={tr("Параметры демо")}
          >
            <h3>{tr("Акцентный цвет")}</h3>
            <div className="row">
              {["#ff681c", "#64a6ff", "#b599ff", "#36cba0", "#ff89b8"].map(
                (x, i) => (
                  <Button
                    variant="outline"
                    className="swatch"
                    key={x}
                    aria-pressed={color === x}
                    aria-label={tr(
                      [
                        "Оранжевый",
                        "Голубой",
                        "Фиолетовый",
                        "Мятный",
                        "Розовый",
                      ][i],
                    )}
                    style={{ background: x, color: "black" }}
                    onClick={() => setPalette({ ...palette, [brand]: x })}
                  >
                    {color === x && <I.Check />}
                  </Button>
                ),
              )}
            </div>
            <label className="row failure">
              <Switch
                aria-label={tr("Ошибка следующего действия")}
                checked={fail}
                onCheckedChange={Fail}
              />{" "}
              {tr("Ошибка следующего действия")}
            </label>
          </div>
        )}
        {(guide.view === "active" ||
          (guide.view === "welcome" && !page && !ticket)) && (
          <GuideBar
            guide={guide}
            update={setGuide}
            role={role}
            open={() => P(guideTitle)}
          />
        )}
        {ticket ? workspace(ticket) : listPage()}
      </div>
      {stack.map((p, i) => (
        <Modal
          key={i + p.kind}
          title={p.kind}
          player={p.kind === "Игрок" ? p.item : undefined}
          close={back}
          requestDiscard={
            edited && (p.kind === "Корректировка" || p.kind === "Выдать бонус")
              ? () => setDiscard({ leave: back })
              : undefined
          }
        >
          {panel(p)}
          {i === stack.length - 1 && notice}
        </Modal>
      ))}
      {popup && (
        <Modal small={popup !== guideTitle} title={popup} close={() => P("")}>
          {popup === guideTitle ? (
            <GuidePanel guide={guide} update={setGuide} close={() => P("")} />
          ) : popup === "Поиск" ? (
            <>
              <Input
                autoFocus
                aria-label={tr("Глобальный поиск")}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) return;
                  if (e.key === "ArrowDown" && results.length) {
                    e.preventDefault();
                    e.currentTarget.closest("dialog")?.querySelector<HTMLButtonElement>(".result")?.focus();
                  }
                  if (
                    e.key === "Enter" &&
                    query.trim()
                  ) {
                    e.preventDefault();
                    e.stopPropagation();
                    results[0]?.go();
                  }
                }}
                className="full"
                placeholder={tr("ID, телефон, email или № тикета")}
                value={query}
                onChange={(e) => Q(e.target.value)}
              />
              <p role="status" className="muted">
                {results.length > resultLimit
                  ? `${tr("Показано")} ${resultLimit} ${tr("из")} ${results.length} · ${tr("Уточните запрос")}`
                  : results.length
                    ? tr("Найдено") + " " + results.length
                    : tr(
                        "Совпадений нет. Проверьте номер или выберите другой бренд.",
                      )}
              </p>
              {results.slice(0, resultLimit).map((x, index) => (
                <Button
                  variant="ghost"
                  key={x.title}
                  className={
                    query ? "flat full result" : "flat full result suggestion"
                  }
                  style={{ animationDelay: `${index * 30}ms` }}
                  data-default={index === 0 && !!query.trim()}
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
                    event.preventDefault();
                    const button = event.currentTarget;
                    const next = event.key === "ArrowDown" ? button.nextElementSibling :
                      index ? button.previousElementSibling : button.closest("dialog")?.querySelector("input");
                    if (next instanceof HTMLElement) next.focus();
                  }}
                  onClick={x.go}
                >
                  <span>
                    {referenceText(x.title)}
                    {x.detail && <small className="muted">{x.detail}</small>}
                  </span>
                  <Kbd aria-hidden="true" className="end">Enter</Kbd>
                </Button>
              ))}
            </>
          ) : (
            <div className="inbox">
              {unreadTickets.map(replyNotice)}
              {unread.map((r) => (
                <Button
                  variant="outline"
                  key={r.id}
                  onClick={() => {
                    r.unread = false;
                    visit(r.t);
                  }}
                >
                  №{r.id} · {tr(r.status)} · #{r.t.id}
                </Button>
              ))}
              {updates.map(({ icon: Icon, title, body }) => (
                <div className="news" key={title}>
                  <Icon />
                  <div>
                    <b>{tr(title)}</b>
                    <p>{tr(body)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
      {discard && (
        <ActionDialog
          title="Закрыть без сохранения?"
          message={tr("Введённые данные будут потеряны.")}
          close={() => setDiscard(null)}
        >
          <Button variant="outline" onClick={() => {
            setDiscard(null);
            discard.leave();
          }}>
            {tr("Сбросить изменения")}
          </Button>
          <Button className="primary" onClick={() => setDiscard(null)}>
            {tr("Продолжить редактирование")}
          </Button>
        </ActionDialog>
      )}
      {confirm && (
        <ActionDialog
          title="Подтверждение"
          message={referenceText(tr(confirm.text))}
          close={() => ask(null)}
        >
          <Button
            variant="outline"
            onClick={(e) =>
              e.currentTarget
                .closest("dialog")
                ?.dispatchEvent(new Event("cancel", { cancelable: true }))
            }
          >
            {tr("Отмена")}
          </Button>
          <Button
            variant="default"
            className={confirm.positive ? "primary positive" : "primary"}
            onClick={() => {
              ask(null);
              confirm.go();
            }}
          >
            {tr("Подтвердить")}
          </Button>
        </ActionDialog>
      )}
      {busy && (
        <Modal small title="Выполняем действие…" close={() => {}}>
          <Skeleton className="skeleton short" />
        </Modal>
      )}
      {shift.paused && (
        <ActionDialog
          title="Смена на паузе"
          message={tr("Рабочее время остановлено. Сроки SLA продолжают идти.")}
          close={() => checkpoint(false)}
        >
          <Button className="primary" onClick={() => checkpoint(false)}>
            {tr("Продолжить работу")}
          </Button>
        </ActionDialog>
      )}
      {!stack.length && notice}
      <div role="status" className="reply-alert">
        {showReply && !stack.length && !popup && !confirm && !shift.paused && (
          <>
            {replyNotice(latest)}
            <Button
              variant="ghost"
              className="flat dismiss-reply"
              aria-label={tr("Скрыть уведомление")}
              onClick={() => dismissReply(Date.now())}
            >
              <I.X />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <TooltipProvider delay={480}>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </TooltipProvider>,
);
