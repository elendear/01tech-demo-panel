import { Ticket } from "@/src/domain/data";

export const slaRanges = [
  "Просрочено",
  "До 5 мин",
  "5–15 мин",
  "15–30 мин",
  "30–60 мин",
  "От 60 мин",
  "Без SLA",
];
export function slaRange(t: Ticket, clock: number) {
  if (t.s === 4) return slaRanges[6];
  const seconds = t.sla - clock;
  return slaRanges[
    [0, 300, 900, 1800, 3600].filter((limit) => seconds >= limit).length
  ];
}
