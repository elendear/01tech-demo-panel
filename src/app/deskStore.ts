import { seed, type Data } from "@/src/domain/data";
import {
  clearView,
  decodeDesk,
  readPreference,
  readView,
  saveDesk,
  savePreference,
  snapshotKey,
  viewKey,
  type View,
} from "./storage";

// Dialogs and delayed actions hold entity references. Keep those references live
// while reconnecting the graph received from another tab, including new rows.
function reconcile(db: Data, incoming: Data) {
  function merge<T extends { id: string | number }>(local: T[], fresh: T[]) {
    const byId = new Map(local.map((item) => [item.id, item]));
    const merged = fresh.map((item) =>
      Object.assign(byId.get(item.id) ?? item, item),
    );
    local.splice(0, local.length, ...merged);
    return new Map(merged.map((item) => [item.id, item]));
  }
  const clients = merge(db.clients, incoming.clients);
  const tickets = merge(db.tickets, incoming.tickets);
  merge(db.orders, incoming.orders);
  merge(db.tx, incoming.tx);
  for (const row of [...db.tickets, ...db.orders, ...db.tx])
    row.p = clients.get(row.p.id)!;
  const requests = merge(db.requests, incoming.requests);
  for (const r of db.requests) r.t = tickets.get(r.t.id)!;
  db.audit = incoming.audit;
  for (const a of db.audit) {
    a.t = tickets.get(a.t.id)!;
    if (a.operation) a.operation = requests.get(a.operation.id)!;
  }
}

function readRaw() {
  try {
    return localStorage.getItem(snapshotKey);
  } catch {
    return null;
  }
}

export type Commit = (change: () => boolean) => void;

export function createDeskStore() {
  let raw = readRaw();
  const previous = decodeDesk(raw);
  const db = previous?.db ?? seed();
  const startedAt = previous?.startedAt ?? Date.now();
  const progress = readPreference<Partial<View>>("progress", {});
  const saved = readView<Partial<View>>(
    viewKey,
    db,
    startedAt,
    previous?.stack
      ? previous
      : progress.startedAt === startedAt
        ? progress
        : {},
  );
  // Legacy drafts without a role belong only to the employee who saved them.
  const legacy = previous?.draft;
  if (legacy) {
    for (const [key, text] of Object.entries(legacy)) {
      if (!/^\d+$/.test(key)) continue;
      legacy[(previous.role ?? saved.role ?? 1) + ":" + key] = text;
      delete legacy[key];
    }
  }
  let state = { revision: 0, failed: false };
  const listeners = new Set<() => void>();
  function notify(failed: boolean) {
    state = { revision: state.revision + 1, failed };
    listeners.forEach((fn) => fn());
  }

  function reset() {
    clearView();
    location.reload();
  }

  function refresh() {
    const latest = readRaw();
    if (latest === raw) return true;
    const remote = decodeDesk(latest);
    if (!remote || remote.startedAt !== startedAt) {
      reset();
      return false;
    }
    reconcile(db, remote.db);
    raw = latest;
    notify(false);
    return true;
  }

  // Read, validate the action against the latest state, then persist before
  // releasing the lock. A storage event can arrive later than a local click.
  const commit: Commit = (change) => {
    const apply = () => {
      if (!listeners.size || !refresh()) return;
      if (!change()) return;
      const next = saveDesk({ db, startedAt });
      if (next) raw = next;
      notify(!next);
    };
    if (navigator.locks) void navigator.locks.request(snapshotKey, apply);
    else apply();
  };

  function storage(event: StorageEvent) {
    if (event.key !== snapshotKey) return;
    if (event.newValue === null) reset();
    else refresh();
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener("storage", storage);
    document.addEventListener("visibilitychange", refresh);
    if (!previous || previous.stack || previous.draft) {
      commit(() => {
        if (previous?.draft && !savePreference("drafts", previous.draft)) {
          notify(true);
          return false;
        }
        return !previous || !!previous.stack || !!previous.draft;
      });
    } else refresh();
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", storage);
      document.removeEventListener("visibilitychange", refresh);
    };
  }
  return {
    db,
    saved,
    startedAt,
    legacy,
    commit,
    subscribe,
    getSnapshot: () => state,
  };
}
