import { Player } from "@/src/domain/data";

export function match(v: string, q = "", phone?: string) {
  const term = q.trim().toLowerCase();
  return (
    v.toLowerCase().includes(term) ||
    (!!phone &&
      /^\+?[\d\s]+$/.test(term) &&
      phone.replace(/\s/g, "").includes(term.replace(/\s/g, "")))
  );
}

export const playerText = (p: Player) =>
  [p.id, p.name, p.email, p.phone].join(" ");
