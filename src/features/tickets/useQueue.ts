import React from "react";
import { useTranslate } from "@/src/shared/language";
import { type Sort } from "@/src/app/storage";
import { useEffect, useSyncExternalStore } from "react";
import { staff, statuses, priorities, Ticket } from "@/src/domain/data";
import { slaRange } from "@/src/domain/sla";
import { match, playerText } from "@/src/domain/search";
import { compare } from "@/src/shared/sort";
import { type Clock } from "@/src/app/clock";

export function useQueue({
  tickets,
  role,
  filters,
  sort,
  tab,
  checked,
  setChecked,
  anchor,
  ticket,
  clock,
}: {
  tickets: Ticket[];
  role: number;
  filters: Record<string, string>;
  sort: Sort;
  tab: number;
  checked: number[];
  setChecked: React.Dispatch<React.SetStateAction<number[]>>;
  anchor: React.RefObject<number | null>;
  ticket: Ticket | null;
  clock: Clock;
}) {
  const tr = useTranslate();
  // Only re-render the queue when a ticket actually crosses the selected SLA boundary.
  const range = filters.SLA;
  const matching = useSyncExternalStore(clock.subscribe, () =>
    range
      ? tickets
          .filter((t) => slaRange(t, clock.elapsed()) === range)
          .map((t) => t.id)
          .join(",")
      : "",
  );
  const included = new Set(matching.split(",").map(Number));
  const groups = [
    tickets,
    tickets.filter((t) => t.a === role),
    tickets.filter((t) => t.a < 0),
    tickets.filter((t) => t.s === 3),
  ];
  const f = filters,
    ok = (k, v) => !f[k] || f[k] === v;
  const ticketValues = (t: Ticket) => [
    null,
    t.id,
    t.title,
    t.p.name,
    t.p.brand,
    t.cat,
    priorities.indexOf(t.priority),
    t.s,
    staff[t.a] ?? null,
    t.s === 4 ? null : t.sla,
    t.updated,
  ];
  const queue = groups[tab]
    .filter(
      (t) =>
        match(
          "#" + t.id + " " + tr(t.title) + " " + playerText(t.p),
          f.q,
          t.p.phone,
        ) &&
        ok("Статус", statuses[t.s]) &&
        ok("Приоритет", t.priority) &&
        ok("Категория", t.cat) &&
        ok("Исполнитель", staff[t.a] || "Не назначен") &&
        (!range || included.has(t.id)) &&
        ok("VIP", t.p.vip ? "Только VIP" : "Без VIP"),
    )
    .sort((a, b) =>
      compare(
        ticketValues(a)[sort.column],
        ticketValues(b)[sort.column],
        sort.direction,
      ),
    );
  const visibleChecked = queue.filter((t) => checked.includes(t.id));
  const visibleIds = queue.map((t) => t.id).join(",");
  useEffect(() => {
    const ids = new Set(visibleIds.split(",").map(Number));
    setChecked((prev) =>
      prev.every((id) => ids.has(id)) ? prev : prev.filter((id) => ids.has(id)),
    );
    if (anchor.current !== null && !ids.has(anchor.current))
      anchor.current = null;
  }, [visibleIds]);
  function toggleRow(id: number, shift: boolean) {
    const from = shift ? queue.findIndex((t) => t.id === anchor.current) : -1;
    const to = queue.findIndex((t) => t.id === id);
    const range =
      from < 0
        ? [id]
        : queue
            .slice(Math.min(from, to), Math.max(from, to) + 1)
            .map((t) => t.id);
    if (from < 0) anchor.current = id;
    setChecked((prev) => {
      const next = new Set(prev),
        remove = next.has(id);
      for (const row of range)
        if (remove) next.delete(row);
        else next.add(row);
      return [...next];
    });
  }
  const order = ticket && queue.includes(ticket) ? queue : tickets;
  return { groups, queue, visibleChecked, toggleRow, order, ok };
}
