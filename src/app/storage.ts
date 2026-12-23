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
  color: string;
  tab: number;
  filters: Record<string, string>;
  checked: number[];
  anchor: number | null;
  cursor: number;
  stack: Panel[];
  popup: string;
  fail: boolean;
  showTools: boolean;
  seen: number[];
  draft?: Record<string, string>;
  note: boolean;
  extra: boolean;
  comment?: string;
  form: Record<string, unknown>;
  period: string;
  status: string;
  updated: string;
  sort: Sort;
}

const prefix = "invest-desk.v1.";
export const feedbackKey = prefix + "feedback";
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
export type Database = Pick<Snapshot, "db" | "startedAt">;

export function saveDesk(snapshot: Database) {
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
    return raw;
  } catch {
    return null;
  }
}

export function decodeDesk(
  raw: string | null,
): (Database & Partial<Snapshot>) | null {
  try {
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
      (saved.stack !== undefined && !Array.isArray(saved.stack))
    )
      return null;
    return restore(saved);
  } catch {
    return null;
  }
}

// Tab-local views contain references to shared entities, never copies of their histories.
export type View = Omit<Snapshot, "db" | "draft">;
export const viewKey = prefix + "view";
export const draftPrefix = prefix + "draft.";
export const formKey = prefix + "adjustment";
export const reviewKey = prefix + "review";

export function encodeView(value: unknown) {
  return JSON.stringify(value, (_, v) => {
    if (!v || typeof v !== "object" || !Object.hasOwn(v, "id")) return v;
    const table =
      "feed" in v
        ? "tickets"
        : "owner" in v
          ? "requests"
          : "cash" in v
            ? "clients"
            : "symbol" in v
              ? "orders"
              : "tx";
    return { $table: table, key: v.id };
  });
}

export function readView<T>(
  key: string,
  db: Data,
  startedAt: number,
  fallback: T,
): T {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return fallback;
    const saved = JSON.parse(raw, (_, v) => {
      if (!v?.$table) return v;
      const item = db[v.$table].find(
        (item: { id: unknown }) => item.id === v.key,
      );
      if (!item) throw Error("Missing desk item");
      return item;
    });
    return saved.startedAt === startedAt ? saved.value : fallback;
  } catch {
    return fallback;
  }
}

export function writeView(key: string, startedAt: number, value: unknown) {
  try {
    sessionStorage.setItem(key, encodeView({ startedAt, value }));
    return true;
  } catch {
    return false;
  }
}

export function clearView() {
  try {
    for (const key of Object.keys(sessionStorage))
      if (key.startsWith(prefix)) sessionStorage.removeItem(key);
  } catch {
    // Storage may be unavailable in this tab.
  }
}

export function resetDemo() {
  try {
    clearView();
    history.replaceState(null, "", location.pathname);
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
