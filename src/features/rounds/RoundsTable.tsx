import { useTranslate } from "@/src/shared/language";
import { money } from "@/src/domain/data";
import { difference } from "@/src/domain/finance";
import { match } from "@/src/domain/search";
import { Table } from "@/src/shared/Table";
import { Tag } from "@/src/shared/format";
import { PlayerIdentity } from "@/src/features/players/PlayerIdentity";
import { useDesk } from "@/src/app/useDeskModel";

export default function RoundsTable() {
  const tr = useTranslate();
  const {
    data: { rounds },
    queueState: { f, ok },
    navigation: { push },
  } = useDesk();
  const list = rounds.filter(
    (r) =>
      match(r.id + r.p.name + r.p.id, f.q) &&
      ok("Провайдер", r.provider) &&
      ok("Игра", r.game) &&
      ok("Статус", r.status) &&
      ok("Сверка", difference(r) ? "Расхождение" : "Совпадает"),
  );
  return (
    <Table
      amountColumn={8}
      heads={[
        "Раунд",
        "Игрок",
        "Бренд",
        "Игра",
        "Провайдер",
        "Время",
        "Статус",
        "Аномалия",
        "Разница",
      ]}
      values={list.map((r) => [
        r.id,
        r.p.name,
        r.p.brand,
        r.game,
        r.provider,
        r.time,
        r.status,
        r.anomaly,
        difference(r),
      ])}
      rows={list.map((r) => [
        r.id,
        <PlayerIdentity player={r.p} />,
        r.p.brand,
        r.game,
        r.provider,
        r.time,
        <Tag value={r.status} />,
        <strong className="danger">{tr(r.anomaly)}</strong>,
        money(difference(r), r.p),
      ])}
      open={(i) => push("Раунд", list[i])}
    />
  );
}
