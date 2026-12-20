import React from "react";
import { useTranslate } from "@/src/shared/language";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { useState } from "react";
import { match, playerText } from "@/src/domain/search";
import { referenceText } from "@/src/shared/format";
import { useDesk } from "@/src/app/useDeskModel";

export default function GlobalSearch() {
  const tr = useTranslate();
  const {
    dialogs: { popup, query, setQuery },
    data: { tickets, people, rounds, db, visible },
    navigation: { visit, push },
  } = useDesk();
  const [resultLimit, setResultLimit] = useState(6);
  React.useLayoutEffect(() => {
    if (popup !== "Поиск") return;
    const resize = () => {
      // Reserve the header and input, then allow two lines per result.
      const rows = Math.floor(
        (window.innerHeight * 0.8 - 180) / (window.innerWidth < 460 ? 86 : 62),
      );
      setResultLimit(Math.max(1, Math.min(6, rows)));
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [popup]);
  const searchItems: {
    title: string;
    phone?: string;
    detail?: string;
    go: () => void;
  }[] =
    popup !== "Поиск"
      ? []
      : [
          ...tickets.map((t) => ({
            title: "#" + t.id + " " + tr(t.title),
            go: () => visit(t),
          })),
          ...people.map((p) => ({
            title: playerText(p),
            phone: p.phone,
            go: () => push("Игрок", p),
          })),
          ...rounds.map((r) => ({
            title: r.id + " " + r.game,
            detail: r.p.name + " · " + r.time,
            go: () => push("Раунд", r),
          })),
          ...db.tx
            .filter((x) => visible(x.p))
            .map((x) => ({
              title: x.id + " " + tr(x.type),
              go: () => push("Транзакция", x),
            })),
        ];
  const results = searchItems.filter((x) => match(x.title, query, x.phone));
  return (
    <>
      <Input
        autoFocus
        aria-label={tr("Глобальный поиск")}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229)
            return;
          if (e.key === "ArrowDown" && results.length) {
            e.preventDefault();
            e.currentTarget
              .closest("dialog")
              ?.querySelector<HTMLButtonElement>(".result")
              ?.focus();
          }
          if (e.key === "Enter" && query.trim()) {
            e.preventDefault();
            e.stopPropagation();
            results[0]?.go();
          }
        }}
        className="full"
        placeholder={tr("ID, телефон, email или № тикета")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p role="status" className="muted">
        {results.length > resultLimit
          ? `${tr("Показано")} ${resultLimit} ${tr("из")} ${results.length} · ${tr("Уточните запрос")}`
          : results.length
            ? tr("Найдено") + " " + results.length
            : tr("Совпадений нет. Проверьте номер или выберите другой бренд.")}
      </p>
      {results.slice(0, resultLimit).map((x, index) => (
        <Button
          variant="ghost"
          key={x.title}
          className={query ? "flat full result" : "flat full result suggestion"}
          style={{ animationDelay: `${index * 30}ms` }}
          data-default={index === 0 && !!query.trim()}
          onKeyDown={(event) => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            const button = event.currentTarget;
            const next =
              event.key === "ArrowDown"
                ? button.nextElementSibling
                : index
                  ? button.previousElementSibling
                  : button.closest("dialog")?.querySelector("input");
            if (next instanceof HTMLElement) next.focus();
          }}
          onClick={x.go}
        >
          <span>
            {referenceText(x.title)}
            {x.detail && <small className="muted">{x.detail}</small>}
          </span>
          <Kbd aria-hidden="true" className="end">
            Enter
          </Kbd>
        </Button>
      ))}
    </>
  );
}
