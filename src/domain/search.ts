import { Client } from "@/src/domain/data";

export function match(v: string, q = "", phone?: string) {
  const term = q.trim().toLowerCase();
  return (
    v.toLowerCase().includes(term) ||
    (!!phone &&
      /^\+?[\d\s]+$/.test(term) &&
      phone.replace(/\s/g, "").includes(term.replace(/\s/g, "")))
  );
}

export const clientText = (p: Client) =>
  [p.id, p.account, p.name, p.email, p.phone].join(" ");
