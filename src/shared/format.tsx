import { useTranslate } from "@/src/shared/language";
import { Badge } from "@/components/ui/badge";
import { Player } from "@/src/domain/data";

// Keep identifiers and formatted amounts aligned even when embedded in prose.
export function referenceText(text: string) {
  return text
    .split(
      /((?:EXT-TX-|TX-|R-|P-|#|№)\d+|(?:€|SEK)\u00a0-?[\d\u00a0]+,\d{2}|\d+ FS)/g,
    )
    .map((part, i) =>
      i % 2 ? (
        <span className="identifier" key={i}>
          {part}
        </span>
      ) : (
        part
      ),
    );
}
export function Tag({ value }) {
  const tr = useTranslate();
  return (
    <Badge
      variant="secondary"
      className={
        "tag " +
        ([
          "Самоисключение",
          "Заблокирован",
          "Эскалация",
          "Отклонена",
          "Не закрыт",
          "Требует Head",
        ].includes(value)
          ? "red"
          : [
                "Решён",
                "Одобрена",
                "Завершён",
                "Применена",
                "Выполнена",
                "Пройден",
                "Активен",
              ].includes(value)
            ? "green"
            : ["В работе", "В процессе"].includes(value)
              ? "orange"
              : value === "Отменён"
                ? "cancelled"
                : value === "Новый"
                  ? "blue"
                  : "neutral")
      }
    >
      {tr(value)}
    </Badge>
  );
}
export function PlayerHeading({ player }: { player: Player }) {
  return (
    <h2 className="player-heading">
      <span>
        {player.name} <span className="player-id">{player.id}</span>
      </span>
      <span className="player-brand">{player.brand}</span>
    </h2>
  );
}
