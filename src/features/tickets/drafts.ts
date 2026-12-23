import { draftPrefix, readPreference, savePreference } from "@/src/app/storage";

// Separate keys keep one conversation from overwriting drafts for other tickets.
// A tab with its own local edits keeps them when another tab sends a reply.
export function createDraftStore(legacy?: Record<string, string>) {
  const prior = legacy ?? readPreference<Record<string, string>>("drafts", {});
  const drafts = new Map<string, string>();
  const subscribers = new Set<() => void>();
  return {
    subscribe(callback: () => void) {
      subscribers.add(callback);
      return () => {
        subscribers.delete(callback);
      };
    },
    read(key: string) {
      if (!drafts.has(key)) {
        let local: string | null = null;
        try {
          local = sessionStorage.getItem(draftPrefix + key);
        } catch {
          /* use the saved copy */
        }
        drafts.set(
          key,
          local ?? readPreference("draft." + key, prior[key] ?? ""),
        );
      }
      return drafts.get(key)!;
    },
    write(key: string, value: string) {
      drafts.set(key, value);
      subscribers.forEach((fn) => fn());
      try {
        sessionStorage.setItem(draftPrefix + key, value);
      } catch {
        /* fall back to localStorage */
      }
      return savePreference("draft." + key, value);
    },
  };
}
