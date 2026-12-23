import React from "react";
import { Ticket } from "@/src/domain/data";

export function useShortcuts({
  disabled,
  lookup,
  page,
  ticket,
  loading,
  cursor,
  queue,
  setCursor,
  visit,
}: {
  disabled: boolean;
  lookup: () => void;
  page: number;
  ticket: Ticket | null;
  loading: boolean;
  cursor: number;
  queue: Ticket[];
  setCursor: (index: number) => void;
  visit: (t: Ticket) => void;
}) {
  const onKey = React.useEffectEvent((e: KeyboardEvent) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (
      (e.target as HTMLElement).closest?.(
        ".drop-popup, [aria-expanded='true']:is(.drop-trigger, .user)",
      )
    )
      return;
    if (disabled) return;
    if ((e.ctrlKey || e.metaKey) && e.code === "KeyK") {
      e.preventDefault();
      lookup();
      return;
    }
    if (
      page ||
      ticket ||
      /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)
    )
      return;
    if (e.ctrlKey || e.altKey || e.metaKey || loading) return;
    if (e.code === "KeyJ" || e.code === "KeyK") {
      const current = document.activeElement?.closest(
        "tbody tr",
      ) as HTMLTableRowElement | null;
      const pos = current?.sectionRowIndex ?? cursor;
      const next = Math.max(
        0,
        Math.min(queue.length - 1, pos + (e.code === "KeyJ" ? 1 : -1)),
      );
      setCursor(next);
      const row = document.querySelectorAll<HTMLElement>("main tbody tr")[next];
      row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: "nearest" });
    }
    if (e.key === "Enter" && e.target === document.body && queue[cursor])
      visit(queue[cursor]);
  });
  React.useLayoutEffect(() => {
    const key = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
}
