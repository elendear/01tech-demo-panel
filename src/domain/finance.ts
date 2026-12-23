import { staff, date, money, Client, Request, Data } from "@/src/domain/data";
import { canApplyDirectly, approvalBlock } from "@/src/domain/permissions";

export type Order = Data["orders"][number];
export const cents = (value: number) => Math.round(value * 100);
export const difference = (r: Order) =>
  (cents(r.expected) - cents(r.paid)) / 100;
export function parseAmount(value: string | number) {
  const raw = String(value).trim();
  if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d{1,2})?$/.test(raw))
    return NaN;
  return Number(raw.replace(/\s/g, "").replace(",", "."));
}
export const amount = (r: Request) => money(r.amount, r.t.p);
export function existing(requests: Request[], orders: Order[], id: string) {
  if (!id) return;
  const order = orders.find((x) => x.id === id);
  return requests.find(
    (x) =>
      x.orderId === id &&
      (x.status === "Ожидает" ||
        (order && !difference(order) && x.status !== "Отклонена")),
  );
}
export function operationError(
  orders: Order[],
  tr: (key: string) => string,
  p: Client,
  type: string,
  amount: number,
  orderId: string,
) {
  if (p.blocked) return "Счёт заблокирован. Финансовые операции запрещены.";
  const balance = p.cash;
  if (type === "Списание" && cents(balance) < cents(amount))
    return (
      tr("Недостаточно средств. Доступно") + " " + tr(money(balance, p)) + "."
    );
  if (!orderId) return "";
  const rd = orders.find((x) => x.id === orderId && x.p === p);
  if (!rd || difference(rd) <= 0) return "Нет расхождения по ордеру.";
  if (type !== "Начисление")
    return "Для зачисления по сделке выберите «Начисление». Для списания уберите привязку к ордеру.";
  if (amount > difference(rd))
    return (
      tr("Осталось зачислить по ордеру —") +
      " " +
      tr(money(difference(rd), p)) +
      "."
    );
  return "";
}
export function applyOperation(
  db: Data,
  tr: (key: string) => string,
  r: Request,
) {
  const p = r.t.p;
  const error = operationError(db.orders, tr, p, r.type, r.amount, r.orderId);
  if (error) return error;
  r.appliedAt = date();
  const sum = r.type === "Списание" ? -r.amount : r.amount;
  p.cash = (cents(p.cash) + cents(sum)) / 100;
  db.tx.unshift({
    p,
    id: "TX-" + (95000 + db.tx.length),
    sum,
    type: r.type,
    orderId: r.orderId,
    time: r.appliedAt,
    method: "Брокерский счёт",
    status: "Выполнена",
  });
  const rd = db.orders.find((x) => x.id === r.orderId);
  if (rd) {
    rd.paid = (cents(rd.paid) + cents(sum)) / 100;
    if (!difference(rd)) {
      rd.anomaly = "";
    } else rd.anomaly = "Частичное зачисление";
  }
}

export function reviewRequest(
  db: Data,
  role: number,
  r: Request,
  yes: boolean,
  comment: string,
  tr: (key: string) => string,
) {
  if (r.status !== "Ожидает") return "Заявка уже обработана";
  const why = approvalBlock(role, r);
  if (why) return why;
  if (!yes && !comment.trim()) return "Укажите причину отклонения";
  if (yes) {
    const error = applyOperation(db, tr, r);
    if (error) return error;
  }
  r.status = yes ? "Одобрена" : "Отклонена";
  r.decision = staff[role] + " · " + comment;
  r.unread = true;
}

export function submitOperation(
  db: Data,
  role: number,
  p: Client,
  request: Request,
  tr: (key: string) => string,
) {
  if (request.t?.p !== p) return "Выберите тикет клиента";
  if (existing(db.requests, db.orders, request.orderId))
    return "Корректировка по ордеру уже существует";
  const error = operationError(
    db.orders,
    tr,
    p,
    request.type,
    request.amount,
    request.orderId,
  );
  if (error) return error;
  if (canApplyDirectly(role, request.amount)) {
    const failure = applyOperation(db, tr, request);
    if (failure) return failure;
  }
  db.requests.unshift(request);
}
