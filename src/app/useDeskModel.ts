import { canManageTeam } from "@/src/domain/permissions";
import { readRoute, routeUrl } from "./routes";
import React from "react";
import { createDeskStore } from "./deskStore";
import { useTranslate } from "@/src/shared/language";
import { type Sort, type Panel } from "@/src/app/storage";
import { useState, useEffect, useRef, createContext, useContext } from "react";
import {
  staff,
  statuses,
  date,
  Ticket,
  Client,
  Request,
  Data,
} from "@/src/domain/data";
import { difference } from "@/src/domain/finance";
import { createClock } from "@/src/app/clock";
import { useReplies } from "@/src/app/useReplies";
import { createDraftStore } from "@/src/features/tickets/drafts";
import { useQueue } from "@/src/features/tickets/useQueue";
import { useDeskPersistence } from "@/src/app/useDeskPersistence";
import { useShortcuts } from "@/src/app/useShortcuts";
import { useGuide } from "@/src/features/onboarding/useGuide";
import { useActions } from "@/src/app/useActions";
import { recordEvent } from "@/src/domain/history";
import { updates } from "@/src/app/updates";
import { editorValues } from "@/src/features/finance/operationForm";

export function useDeskModel() {
  const tr = useTranslate();

  const [store] = useState(createDeskStore);
  const { db, saved: restored, startedAt, commit } = store;
  const [initial] = useState(() =>
    readRoute(location.search, db, restored.role ?? 1),
  );
  const [orderPage, setOrderPage] = useState(initial.orderPage);
  const [saved] = useState(() =>
    new URLSearchParams(location.search).has("section") &&
    history.state?.desk !== location.search
      ? {
          ...restored,
          ...initial,
          popup: "",
          checked: [],
          cursor: -1,
          note: false,
          period: "",
          status: "",
          comment: "",
          form: {},
        }
      : restored,
  );
  const { revision, failed } = React.useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
  );
  const [sectionsOpen, setSectionsOpen] = useState(false);

  const [clock] = useState(() => createClock(startedAt));
  const [drafts] = useState(() => createDraftStore(store.legacy));
  const [draftError, setDraftError] = useState(false);
  const [page, setPage] = useState(saved?.page ?? 0),
    [ticket, focus] = useState<Ticket | null>(saved?.ticket ?? null),
    [role, setRole] = useState(saved?.role ?? 1),
    [color, setColor] = useState(saved?.color ?? "#64a6ff"),
    [tab, setTab] = useState(saved?.tab ?? 0),
    [filters, setFilters] = useState<Record<string, string>>(
      saved?.filters ?? {},
    ),
    [checked, setChecked] = useState<number[]>(saved?.checked ?? []),
    [cursor, setCursor] = useState(saved?.cursor ?? -1),
    [stack, setStack] = useState<Panel[]>(saved?.stack ?? []),
    [popup, setPopup] = useState(saved?.popup ?? ""),
    [dismissedAt, dismissReply] = useState(0),
    [showTools, setTools] = useState(saved?.showTools ?? false),
    [seen, setSeen] = useState<number[]>(saved?.seen ?? []),
    [note, setNote] = useState(saved?.note ?? false),
    [extra, setExtra] = useState(saved?.extra ?? false),
    [confirm, ask] = useState<{
      text: string;
      label: string;
      positive?: boolean;
      go: () => void;
    } | null>(null),
    [comment, setComment] = useState(saved?.comment ?? ""),
    [form, setForm] = useState<any>(saved?.form ?? {}),
    [discard, setDiscard] = useState<{ leave: () => void } | null>(null),
    [period, setPeriod] = useState(saved?.period ?? ""),
    [status, setStatus] = useState(saved?.status ?? ""),
    [updated, setUpdated] = useState(() => saved?.updated ?? date().slice(-5)),
    [loading, setLoading] = useState(true);

  const unsaved = useRef(new Set<string>());
  function protect(leave: () => void, kind?: string) {
    if (kind ? !unsaved.current.has(kind) : !unsaved.current.size) return false;
    setDiscard({ leave });
    return true;
  }
  const { guide, setGuide, checkTask } = useGuide(
    saved?.guide,
    role,
    popup,
    stack,
    setPopup,
  );
  const actions = useActions(commit, setUpdated, saved?.fail ?? false);
  const { busy, fail, retry, run, clearRetry } = actions;
  useReplies(db, ticket, role, commit, setUpdated, revision);
  useEffect(() => {
    const loadTimer = setTimeout(() => setLoading(false), 380);
    return () => clearTimeout(loadTimer);
  }, []);
  const [shift, setShift] = useState(
    () =>
      saved?.shift ?? {
        seconds: staff.map(() => 0),
        since: clock.elapsed(),
        paused: false,
      },
  );
  function checkpoint(paused: boolean) {
    const now = clock.elapsed();
    const seconds = [...shift.seconds];
    if (!shift.paused) seconds[role] += Math.max(0, now - shift.since);
    setShift({ seconds, since: now, paused });
  }
  const anchor = useRef<number | null>(saved?.anchor ?? null);
  function resetSelection() {
    anchor.current = null;
    setChecked([]);
  }
  function clear(keepExpanded = false) {
    setFilters({});
    setOrderPage(1);
    resetSelection();
    setCursor(-1);
    if (!keepExpanded) setExtra(false);
  }
  function home(i = 0) {
    setSectionsOpen(false);
    clearRetry();
    setPage(i);
    focus(null);
    setPopup("");
    setStack([]);
    clear();
    setTab(0);
  }
  function visit(t: Ticket) {
    setSectionsOpen(false);
    if (retry.current) {
      clearRetry();
    }
    if (page !== 0) {
      clear();
      setTab(0);
    }
    focus(t);
    setPage(0);
    setStack([]);
    setPopup("");
    setNote(false);
    resetSelection();
    setCursor(-1);
  }
  function push(kind: string, item: any, tab = 0) {
    if (retry.current) {
      clearRetry();
    }
    setPopup("");
    if (kind === "Клиент") {
      setPeriod("");
      setStatus("");
    }
    if (kind === "Заявка") setComment("");
    setStack((s) => [...s.slice(0, 1), { kind, item, tab }]);
  }
  const back = () => {
    if (retry.current) {
      clearRetry();
    }
    setStack((s) => s.slice(0, -1));
  };
  const { clients: people, tickets, requests, orders } = db;
  const logs = db.audit.filter((a) => canManageTeam(role) || role === a.actor);
  const f = filters,
    filter = (k, v) => {
      setOrderPage(1);
      setFilters({ ...f, [k]: v });
      resetSelection();
      setCursor(-1);
    };
  const [sort, setSort] = useState<Sort>(
    saved?.sort ?? { column: 9, direction: 1 },
  );
  const url = routeUrl({ page, ticket, stack, tab, filters, orderPage });
  const previousUrl = useRef<string | null>(null);
  React.useLayoutEffect(() => {
    if (previousUrl.current === null || location.search === url)
      history.replaceState({ desk: url }, "", url);
    else history.pushState({ desk: url }, "", url);
    previousUrl.current = url;
  }, [url]);
  const navigateHistory = React.useEffectEvent(() => {
    const next = readRoute(location.search, db, role);
    const target = routeUrl(next);
    if (target === url && location.search !== url) {
      history.replaceState({ desk: url }, "", url);
      return;
    }
    if (next.page === page && next.tab === tab) {
      // A local back/forward action may return to a filtered list.
      // Keep private search text out of the address and browser history.
      for (const key of [
        "q",
        "min",
        "max",
        "Исполнитель",
        "Инициатор",
        "Сотрудник",
      ])
        if (filters[key]) next.filters[key] = filters[key];
    }
    const apply = () => {
      home(next.page);
      setDiscard(null);
      ask(null);
      setNote(false);
      setPeriod("");
      setStatus("");
      setComment("");
      focus(next.ticket);
      setTab(next.tab);
      setStack(next.stack);
      setFilters(next.filters);
      setOrderPage(next.orderPage);
    };
    if (busy || protect(apply)) history.pushState({ desk: url }, "", url);
    else {
      if (target !== location.search)
        history.replaceState({ desk: target }, "", target);
      apply();
    }
  });
  useEffect(() => {
    const onPop = () => navigateHistory();
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const storageFailed = useDeskPersistence({
    startedAt,
    guide,
    shift,
    anchor: anchor.current,
    page,
    ticket,
    role,
    color,
    tab,
    filters,
    checked,
    cursor,
    stack,
    popup,
    fail,
    showTools,
    seen,

    note,
    extra,
    comment,
    form,
    period,
    status,
    updated,
    sort,
  });
  const { groups, queue, visibleChecked, toggleRow, order, ok } = useQueue({
    tickets,
    role,
    filters,
    sort,
    tab,
    checked,
    setChecked,
    anchor,
    ticket,
    clock,
  });
  const returnTo = useRef<number | null>(null);
  React.useLayoutEffect(() => {
    if (ticket) return;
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
    setPopup("Поиск");
  }

  useShortcuts({
    disabled: Boolean(shift.paused || busy || stack.length || popup || confirm),
    lookup,
    page,
    ticket,
    loading,
    cursor,
    queue,
    setCursor,
    visit,
  });
  function record(
    t: Ticket,
    action: string,
    entry: string | { request: Request; description: string },
    kind = "system",
  ) {
    recordEvent(db, role, t, action, entry, kind);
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
  function start(p: Client, r?: Data["orders"][number]) {
    const choices = tickets.filter((t) => t.p === p);
    if (p.blocked || !choices.length) return;
    const context = ticket?.p === p ? ticket : undefined;
    const initial = {
      p,
      choices,
      chooseTicket: !context && choices.length > 1,
      t: context ?? (choices.length === 1 ? choices[0] : undefined),
      orderId: r?.id || "",
      value: r ? difference(r) : "",
      type: "Начисление",
      reason: r ? "Ошибка расчётов" : "",
      text: r ? tr("Не зачислены средства по ордеру") + " " + r.id + "." : "",
    };
    setForm({ ...initial, original: editorValues(initial) });
    push("Корректировка", p);
  }

  return {
    commit,
    clock,
    session: { role, setRole, color, setColor },
    data: { db, tickets, people, orders, requests, logs },
    navigation: {
      page,
      ticket,
      visit,
      home,
      focus,
      push,
      back,
      lookup,
      stack,
      setStack,
      returnTo,
      start,
      openAudit,
      sectionsOpen,
      setSectionsOpen,
    },
    activity: { guide, setGuide, checkTask, record, change },
    actions,
    shift: { shift, checkpoint },
    inbox: {
      unread,
      unreadTickets,
      notificationCount,
      count,
      latest,
      dismissedAt,
      dismissReply,
      seen,
      setSeen,
    },
    queueState: {
      orderPage,
      setOrderPage,
      f,
      ok,
      filter,
      groups,
      tab,
      setTab,
      clear,
      queue,
      checked,
      visibleChecked,
      setChecked,
      toggleRow,
      sort,
      setSort,
      cursor,
      setCursor,
      anchor,
      order,
      extra,
      setExtra,
    },
    editor: { form, comment, discard, setDiscard, startedAt, unsaved, protect },
    profile: { period, setPeriod, status, setStatus },
    composer: { drafts, setDraftError, note, setNote },
    dialogs: { popup, setPopup, confirm, ask },
    display: {
      loading,
      setLoading,
      updated,
      setUpdated,
      showTools,
      setTools,
      storageFailed: storageFailed || draftError || failed,
    },
  };
}
export type DeskModel = ReturnType<typeof useDeskModel>;
export const DeskContext = createContext<DeskModel | null>(null);
export function useDesk() {
  const desk = useContext(DeskContext);
  if (!desk) throw new Error("Missing desk exchange");
  return desk;
}
