import { useTranslate } from "@/src/shared/language";
import { Badge } from "@/components/ui/badge";
import { Client } from "@/src/domain/data";

// Keep identifiers and formatted amounts aligned even when embedded in prose.
export function referenceText(text: string) {
  return text
    .split(
      /((?:EXT-TX-|TX-|O-|C-|A-|#|№)\d+|(?:€|SEK)\u00a0-?[\d\u00a0]+,\d{2}|-?€[\d,]+\.\d{2})/g,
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
          "Блокировка",
          "Заблокирован",
          "Эскалация",
          "Отклонена",
          "Требует Head",
        ].includes(value)
          ? "red"
          : [
                "Решён",
                "Одобрена",
                "Исполнен",
                "Применена",
                "Выполнена",
                "Пройден",
                "Активен",
              ].includes(value)
            ? "green"
            : ["В работе", "Открыт"].includes(value)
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
export function ClientHeading({ client }: { client: Client }) {
  return (
    <h2 className="client-heading">
      <span>
        {client.name} <span className="client-id">{client.id}</span>
      </span>
    </h2>
  );
}
