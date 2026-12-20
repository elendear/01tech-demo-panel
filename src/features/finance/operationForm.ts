// Only compare editable fields. Ticket activity and balance updates are external.
export function editorValues({
  t,
  rid,
  type,
  wallet,
  value,
  reason,
  text,
  x,
  days,
}) {
  return JSON.stringify([
    t?.id,
    rid,
    type,
    wallet,
    String(value),
    reason,
    text,
    String(x),
    String(days),
  ]);
}
