import { Request } from "@/src/domain/data";

const limits = [0, 100, 1000, Infinity] as const;
export const canManageTeam = (role: number) => role >= 2;
export const needsHead = (amount: number) => amount > limits[2];
export const canApplyDirectly = (role: number, amount: number) =>
  role > 0 && amount <= limits[role];

export function approvalBlock(role: number, request: Request) {
  if (request.owner === role) return "Нельзя рассматривать свою заявку";
  if (!canManageTeam(role)) return "Нужна роль тимлида или Head";
  if (!canApplyDirectly(role, request.amount)) return "Требует Head";
  return "";
}

export function approvalStatus(role: number, request: Request) {
  return request.status === "Ожидает" && role === 2 && needsHead(request.amount)
    ? "Требует Head"
    : request.status;
}
