import { recordHref } from "@/src/app/routes";
import { useTranslate } from "@/src/shared/language";
import { staff, roles } from "@/src/domain/data";
import { amount } from "@/src/domain/finance";
import { match } from "@/src/domain/search";
import { Table } from "@/src/shared/Table";
import { referenceText } from "@/src/shared/format";
import { useDesk } from "@/src/app/useDeskModel";

export default function AuditTable() {
  const tr = useTranslate();
  const {
    data: { logs },
    queueState: { f, ok },
    navigation: { openAudit },
  } = useDesk();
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
          ? [10, 12, 12, 14, 8, 19, 11, 14]
          : [10, 12, 12, 14, 8, 30, 14]
      }
      heads={[
        "Время",
        "Сотрудник",
        "Роль",
        "Действие",
        "Объект",
        "Детали",
        ...(showAmount ? ["Сумма"] : []),
        "Клиент",
      ]}
      values={list.map((l) => [
        l.time,
        staff[l.actor],
        roles[l.actor],
        l.action,
        l.t.id,
        l.detail,
        ...(showAmount ? [l.operation?.amount ?? null] : []),
        l.t.p.name,
      ])}
      rows={list.map((l) => [
        l.time,
        staff[l.actor],
        roles[l.actor],
        l.action,
        "#" + l.t.id,
        <div className="detail">{referenceText(tr(l.detail))}</div>,
        ...(showAmount ? [l.operation ? amount(l.operation) : "—"] : []),
        l.t.p.name,
      ])}
      linkColumn={4}
      href={(i) => recordHref(0, "ticket", list[i].t.id)}
      open={(i) => openAudit(list[i])}
    />
  );
}
