import { staff, date, Ticket, Request, Data } from "@/src/domain/data";
import { amount } from "@/src/domain/finance";

export function recordEvent(
  db: Data,
  role: number,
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
