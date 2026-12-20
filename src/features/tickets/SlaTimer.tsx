import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { Ticket } from "@/src/domain/data";
import { useSeconds } from "@/src/app/clock";
import { useDesk } from "@/src/app/useDeskModel";

export function SlaTimer({ ticket: t }: { ticket: Ticket }) {
  const tr = useTranslate();
  const clock = useSeconds(useDesk().clock);
  let n = t.sla - clock,
    a = Math.abs(n);
  return t.s === 4 ? (
    "—"
  ) : (
    <code
      className={n < 0 ? "danger" : n < t.slaDuration * 0.2 ? "warn" : "good"}
    >
      {n < 0 ? (
        "−"
      ) : n < t.slaDuration * 0.2 ? (
        <I.Timer aria-label={tr("Осталось менее 20% времени")} />
      ) : (
        ""
      )}
      {[Math.floor(a / 3600), Math.floor(a / 60) % 60, a % 60]
        .map((x) => String(x).padStart(2, "0"))
        .join(":")}
    </code>
  );
}
