import { useTranslate } from "@/src/shared/language";
import { Ticket } from "@/src/domain/data";
import { useSeconds } from "@/src/app/clock";
import { useDesk } from "@/src/app/useDeskModel";

export function SlaTimer({ ticket: t }: { ticket: Ticket }) {
  const tr = useTranslate();
  const clock = useSeconds(useDesk().clock);
  const n = t.sla - clock;
  const a = Math.abs(n);
  const warning = n >= 0 && n < t.slaDuration * 0.2;
  return t.s === 4 ? (
    "—"
  ) : (
    <code
      className={`sla-timer ${n < 0 ? "danger" : warning ? "warn" : "good"}`}
      aria-description={warning ? tr("Осталось менее 20% времени") : undefined}
    >
      {n < 0 && "−"}
      {[Math.floor(a / 3600), Math.floor(a / 60) % 60, a % 60]
        .map((x) => String(x).padStart(2, "0"))
        .join(":")}
    </code>
  );
}
