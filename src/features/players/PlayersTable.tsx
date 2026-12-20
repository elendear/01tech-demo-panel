import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { Hint } from "@/components/ui/tooltip";
import { money } from "@/src/domain/data";
import { match, playerText } from "@/src/domain/search";
import { Table } from "@/src/shared/Table";
import { Tag } from "@/src/shared/format";
import { PlayerIdentity } from "@/src/features/players/PlayerIdentity";
import { useDesk } from "@/src/app/useDeskModel";

export default function PlayersTable() {
  const tr = useTranslate();
  const {
    data: { people },
    queueState: { f, ok },
    navigation: { push },
  } = useDesk();
  const list = people.filter(
    (p) =>
      match(playerText(p), f.q, p.phone) &&
      ok("KYC", p.kyc) &&
      ok("VIP", p.vip || "Без VIP"),
  );
  return (
    <Table
      amountColumn={6}
      widths={[17, 11, 12, 24, 8, 6, 9, 13]}
      heads={[
        "Игрок",
        "Бренд",
        "Страна",
        "Email",
        "VIP",
        "KYC",
        "Баланс",
        "Статус",
      ]}
      values={list.map((p) => [
        p.name,
        p.brand,
        p.country,
        p.email,
        p.vip,
        p.kyc,
        p.cash,
        p.blocked ? "Самоисключение" : "Активен",
      ])}
      rows={list.map((p) => [
        <PlayerIdentity player={p} />,
        p.brand,
        p.country,
        p.email,
        p.vip || "—",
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
        <Tag value={p.blocked ? "Самоисключение" : "Активен"} />,
      ])}
      open={(i) => push("Игрок", list[i])}
    />
  );
}
