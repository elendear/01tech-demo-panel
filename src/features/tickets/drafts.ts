import { readPreference, savePreference } from "@/src/app/storage";

// The text changes per keystroke. Never serialize the whole desk from the composer.
export function createDraftStore(legacy?: Record<string, string>) {
  const drafts = legacy ?? readPreference<Record<string, string>>("drafts", {});
  const subscribers = new Set<() => void>();
  return {
    subscribe(callback: () => void) {
      subscribers.add(callback);
      return () => {
        subscribers.delete(callback);
      };
    },
    read(key: string) {
      return drafts[key] || "";
    },
    write(key: string, value: string) {
      if (value) drafts[key] = value;
      else delete drafts[key];
      subscribers.forEach((fn) => fn());
      return savePreference("drafts", drafts);
    },
  };
}
