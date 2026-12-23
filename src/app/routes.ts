import type { Data } from "@/src/domain/data";
import { canManageTeam } from "@/src/domain/permissions";
import { sections, tabs } from "./navigation";
import type { Panel, View } from "./storage";

const routes = [
  "queue",
  "clients",
  "orders",
  "approvals",
  "portfolios",
  "audit",
];
const records = {
  Клиент: "client",
  Ордер: "order",
  Заявка: "request",
  Транзакция: "transaction",
} as const;
const shareable = {
  Тикер: "symbol",
  Биржа: "exchange",
  Статус: "status",
  Категория: "category",
  Приоритет: "priority",
  Тариф: "plan",
  Сверка: "match",
  KYC: "kyc",
  SLA: "sla",
  Действие: "action",
};
export const sectionHref = (page: number) => "?section=" + routes[page];
export const recordHref = (page: number, key: string, id: string | number) =>
  sectionHref(page) + "&" + key + "=" + encodeURIComponent(id);

type Route = Pick<View, "page" | "ticket" | "tab" | "filters" | "stack"> & {
  orderPage: number;
};
export function routeUrl({
  page,
  tab,
  ticket,
  stack,
  filters,
  orderPage,
}: Route) {
  const q = new URLSearchParams(sectionHref(page));
  if (page === 0 && tab) q.set("tab", String(tab));
  if (ticket) q.set("ticket", String(ticket.id));
  if (page === 2 && orderPage > 1) q.set("page", String(orderPage));
  // Only share named filters. Keep free text, employee names and drafts local.
  for (const [name, key] of Object.entries(shareable))
    if (filters[name]) q.set(key, filters[name]);
  for (const panel of stack) {
    const key = records[panel.kind as keyof typeof records];
    if (!key) break;
    q.set(key, String(panel.item.id));
    if (key === "client" && panel.tab) q.set("clientTab", String(panel.tab));
  }
  return "?" + q;
}
export function readRoute(search: string, db: Data, role: number): Route {
  const q = new URLSearchParams(search);
  let page = Math.max(0, routes.indexOf(q.get("section") ?? ""));
  if (page === 3 && !canManageTeam(role)) page = 0;
  const ticket =
    page === 0
      ? (db.tickets.find((t) => String(t.id) === q.get("ticket")) ?? null)
      : null;
  const index = (key: string, max: number) => {
    const n = Number(q.get(key));
    return Number.isInteger(n) && n >= 0 && n < max ? n : 0;
  };
  const filters: Record<string, string> = {};
  for (const [name, key] of Object.entries(shareable)) {
    const value = q.get(key);
    if (value && value.length <= 80) filters[name] = value;
  }
  const stack: Panel[] = [];
  const lists = {
    Клиент: db.clients,
    Ордер: db.orders,
    Заявка: db.requests.filter((r) => canManageTeam(role) || r.owner === role),
    Транзакция: db.tx,
  };
  for (const [key, id] of q) {
    const kind = Object.keys(records).find((k) => records[k] === key);
    if (!kind || stack.length >= 2 || stack.some((p) => p.kind === kind))
      continue;
    const item = lists[kind].find((x) => String(x.id) === id);
    if (item)
      stack.push({
        kind,
        item,
        tab: key === "client" ? index("clientTab", sections.length) : 0,
      });
  }
  return {
    page,
    ticket,
    filters,
    stack,
    tab: page === 0 ? index("tab", tabs.length) : 0,
    orderPage: page === 2 ? index("page", db.orders.length + 1) || 1 : 1,
  };
}
