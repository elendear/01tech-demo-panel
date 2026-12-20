import type { Data, Ticket } from "@/src/domain/data";
import type { Guide } from "@/src/features/onboarding/guide";

export type Sort = { column: number; direction: 1 | -1 };
export type Panel = { kind: string; item: any; tab?: number };

export interface Snapshot {
  db: Data;
  startedAt: number;
  guide?: Guide;
  shift?: { seconds: number[]; since: number; paused: boolean };
  page: number;
  ticket: Ticket | null;
  role: number;
  brand: string;
  palette: Record<string, string>;
  tab: number;
  filters: Record<string, string>;
  checked: number[];
  anchor: number | null;
  cursor: number;
  stack: Panel[];
  popup: string;
  query: string;
  fail: boolean;
  showTools: boolean;
  seen: number[];
  draft?: Record<string, string>;
  note: boolean;
  extra: boolean;
  comment: string;
  form: Record<string, unknown>;
  period: string;
  status: string;
  updated: string;
  sort: Sort;
}

const prefix = "support-demo.v1.";
export const snapshotKey = prefix + "desk";
export function readPreference<T>(name: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(prefix + name);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}
export function savePreference(name: string, value: unknown) {
  try {
    localStorage.setItem(prefix + name, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// The database comes first. Forms, panels and journal entries refer to the
// same entities, so serializing them as separate objects would break updates.
export function saveDesk(snapshot: Snapshot) {
  try {
    const seen = new WeakMap<object, number>();
    let next = 0;
    const raw = JSON.stringify(snapshot, (_, value) => {
      if (value && typeof value === "object" && Object.hasOwn(value, "id")) {
        const ref = seen.get(value);
        if (ref !== undefined) return { $ref: ref };
        seen.set(value, next++);
      }
      return value;
    });
    localStorage.setItem(snapshotKey, raw);
    return true;
  } catch {
    return false;
  }
}

export function loadDesk(): Snapshot | null {
  try {
    const raw = localStorage.getItem(snapshotKey);
    if (!raw) return null;
    const saved: Snapshot = JSON.parse(raw);
    const entities: object[] = [];
    function restore(value: any): any {
      if (!value || typeof value !== "object") return value;
      if (Object.hasOwn(value, "$ref")) {
        if (!entities[value.$ref]) throw Error("Invalid demo reference");
        return entities[value.$ref];
      }
      if (Object.hasOwn(value, "id")) entities.push(value);
      for (const key of Object.keys(value)) value[key] = restore(value[key]);
      return value;
    }
    if (
      !Number.isFinite(saved.startedAt) ||
      !Array.isArray(saved.db?.tickets) ||
      !Array.isArray(saved.stack)
    )
      return null;
    // Older snapshots stored one draft per ticket and composer mode.
    // Only the employee selected in that snapshot inherits those drafts.
    const legacy = saved.draft ?? {};
    for (const [key, text] of Object.entries(legacy)) {
      if (!/^\d+$/.test(key)) continue;
      legacy[saved.role + ":" + key] = text;
      delete legacy[key];
    }
    return restore(saved);
  } catch {
    return null;
  }
}

export function resetDemo() {
  try {
    const keys = Object.keys(localStorage).filter((key) =>
      key.startsWith(prefix),
    );
    for (const key of keys)
      if (key !== snapshotKey) localStorage.removeItem(key);
    localStorage.removeItem(snapshotKey);
  } finally {
    location.reload();
  }
}
