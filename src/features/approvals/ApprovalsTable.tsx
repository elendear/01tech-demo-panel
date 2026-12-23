import { recordHref } from "@/src/app/routes";
import { useTranslate } from "@/src/shared/language";
import { staff, roles } from "@/src/domain/data";
import { approvalStatus } from "@/src/domain/permissions";
import { parseAmount, amount } from "@/src/domain/finance";
import { match } from "@/src/domain/search";
import { Table } from "@/src/shared/Table";
import { Tag } from "@/src/shared/format";
import { ClientIdentity } from "@/src/features/clients/ClientIdentity";
import { useDesk } from "@/src/app/useDeskModel";

export default function ApprovalsTable() {
  const tr = useTranslate();
  const {
    data: { requests },
    session: { role },
    queueState: { f, ok },
    navigation: { push },
  } = useDesk();
  const list = requests.filter(
    (r) =>
      match([r.id, r.t.id, r.orderId, r.t.p.name, r.t.p.id].join(" "), f.q) &&
      ok("Статус", approvalStatus(role, r)) &&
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
        "Клиент",
        "Сумма",
        "Инициатор",
        "Тикет",
        "Ордер",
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
        r.orderId,
        r.time,
        approvalStatus(role, r),
      ])}
      rows={list.map((r) => [
        r.id,
        r.type,
        <ClientIdentity client={r.t.p} />,
        amount(r),
        <>
          {tr(staff[r.owner])}
          <small>{tr(roles[r.owner])}</small>
        </>,
        "#" + r.t.id,
        r.orderId || "—",
        r.time,
        <Tag value={approvalStatus(role, r)} />,
      ])}
      href={(i) => recordHref(3, "request", list[i].id)}
      open={(i) => push("Заявка", list[i])}
    />
  );
}
