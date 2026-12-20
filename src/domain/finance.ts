import { staff, date, money, Player, Request, Data } from "@/src/domain/data";
import { canApplyDirectly, approvalBlock } from "@/src/domain/permissions";

export type Round = Data["rounds"][number];
export const cents = (value: number) => Math.round(value * 100);
export const difference = (r: Round) => (cents(r.win) - cents(r.paid)) / 100;
export function parseAmount(value: string | number) {
  const raw = String(value).trim();
  if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d{1,2})?$/.test(raw))
    return NaN;
  return Number(raw.replace(/\s/g, "").replace(",", "."));
}
export const amount = (r: Request) =>
  r.type === "Фриспины" ? r.amount + " FS" : money(r.amount, r.t.p);
export function existing(requests: Request[], rounds: Round[], id: string) {
  if (!id) return;
  const round = rounds.find((x) => x.id === id);
  return requests.find(
    (x) =>
      x.rid === id &&
      (x.status === "Ожидает" ||
        (round && !difference(round) && x.status !== "Отклонена")),
  );
}
export function operationError(
  rounds: Round[],
  tr: (key: string) => string,
  p: Player,
  type: string,
  wallet: string,
  amount: number,
  rid: string,
) {
  if (p.blocked) return "Самоисключение. Финансовые операции запрещены.";
  const balance = wallet === "cash" ? p.cash : p.bonus;
  if (type === "Списание" && cents(balance) < cents(amount))
    return tr("Недостаточно средств. Доступно") + " " + money(balance, p) + ".";
  if (!rid) return "";
  const rd = rounds.find((x) => x.id === rid && x.p === p);
  if (!rd || difference(rd) <= 0) return "Нет расхождения по раунду.";
  if (wallet !== "cash" || type !== "Начисление")
    return "Для выплаты по раунду выберите начисление на реальный кошелёк. Для другой операции уберите привязку к раунду.";
  if (amount > difference(rd))
    return (
      tr("Остаток к выплате по раунду —") + " " + money(difference(rd), p) + "."
    );
  return "";
}
export function applyOperation(
  db: Data,
  tr: (key: string) => string,
  r: Request,
) {
  const p = r.t.p;
  const error = operationError(
    db.rounds,
    tr,
    p,
    r.type,
    r.wallet,
    r.amount,
    r.rid,
  );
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
    const rd = db.rounds.find((x) => x.id === r.rid);
    if (rd && key === "cash") {
      rd.paid = (cents(rd.paid) + cents(sum)) / 100;
      if (!difference(rd)) {
        rd.anomaly = "";
        rd.status = "Завершён";
      } else rd.anomaly = "Частичная выплата";
    }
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
  p: Player,
  request: Request,
  tr: (key: string) => string,
) {
  if (request.t?.p !== p) return "Выберите тикет игрока";
  if (existing(db.requests, db.rounds, request.rid))
    return "Корректировка по раунду уже существует";
  const error = operationError(
    db.rounds,
    tr,
    p,
    request.type,
    request.wallet,
    request.amount,
    request.rid,
  );
  if (error) return error;
  if (canApplyDirectly(role, request.amount)) {
    const failure = applyOperation(db, tr, request);
    if (failure) return failure;
  }
  db.requests.unshift(request);
}
