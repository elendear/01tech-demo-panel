import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { Button } from "@/components/ui/button";
import { useSeconds } from "@/src/app/clock";
import { useDesk } from "@/src/app/useDeskModel";

export function ShiftWidget() {
  const tr = useTranslate();
  const {
    clock: timer,
    session: { role },
    data: { db },
    shift: { checkpoint, shift },
  } = useDesk();
  const clock = useSeconds(timer);
  const worked =
    shift.seconds[role] + (shift.paused ? 0 : Math.max(0, clock - shift.since));
  const duration = [
    Math.floor(worked / 3600),
    Math.floor(worked / 60) % 60,
    worked % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  const activity = db.audit.filter((a) => a.actor === role);
  const resolved = new Set(
    activity
      .filter((a) => a.action === "Статус" && a.detail === "Решён")
      .map((a) => a.t.id),
  ).size;
  const replies = activity.filter((a) => a.action === "Ответ").length;
  return (
    <section className="shift" aria-label={tr("Моя смена")}>
      <div className="shift-header">
        <div>
          {tr("Моя смена")}
          <time>{duration}</time>
        </div>
        <Button
          variant="ghost"
          size="icon"
          title={tr("Поставить на паузу")}
          aria-label={tr("Поставить на паузу")}
          onClick={() => checkpoint(true)}
        >
          <I.Pause fill="currentColor" aria-hidden="true" />
        </Button>
      </div>
      <div>
        {tr("Решено тикетов")}
        <strong>{resolved}</strong>
      </div>
      <div>
        {tr("Ответов клиентам")}
        <strong>{replies}</strong>
      </div>
    </section>
  );
}
