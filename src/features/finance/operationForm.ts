// Only compare editable fields. Ticket activity and balance updates are external.
export function editorValues({ t, orderId, type, value, reason, text }) {
  return JSON.stringify([t?.id, orderId, type, String(value), reason, text]);
}
