import { recordHref } from "@/src/app/routes";
import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { Hint } from "@/components/ui/tooltip";
import { money } from "@/src/domain/data";
import { match, clientText } from "@/src/domain/search";
import { Table } from "@/src/shared/Table";
import { Tag } from "@/src/shared/format";
import { ClientIdentity } from "@/src/features/clients/ClientIdentity";
import { useDesk } from "@/src/app/useDeskModel";

export default function ClientsTable() {
  const tr = useTranslate();
  const {
    data: { people },
    queueState: { f, ok },
    navigation: { push },
  } = useDesk();
  const list = people.filter(
    (p) =>
      match(clientText(p), f.q, p.phone) &&
      ok("KYC", p.kyc) &&
      ok("Тариф", p.plan),
  );
  return (
    <Table
      amountColumn={6}
      widths={[17, 11, 12, 24, 8, 6, 9, 13]}
      heads={[
        "Клиент",
        "Счёт",
        "Страна",
        "Email",
        "Тариф",
        "KYC",
        "Баланс",
        "Статус",
      ]}
      values={list.map((p) => [
        p.name,
        p.account,
        p.country,
        p.email,
        p.plan,
        p.kyc,
        p.cash,
        p.blocked ? "Блокировка" : "Активен",
      ])}
      rows={list.map((p) => [
        <ClientIdentity client={p} />,
        p.account,
        p.country,
        p.email,
        p.plan,
        <Hint text={tr(p.kyc)}>
          <span
            role="img"
            tabIndex={0}
            aria-label={tr(p.kyc)}
            className={p.kyc === "Пройден" ? "kyc-icon good" : "kyc-icon warn"}
          >
            {p.kyc === "Пройден" ? <I.Check /> : <I.Eye />}
          </span>
        </Hint>,
        money(p.cash, p),
        <Tag value={p.blocked ? "Блокировка" : "Активен"} />,
      ])}
      href={(i) => recordHref(1, "client", list[i].id)}
      open={(i) => push("Клиент", list[i])}
    />
  );
}
