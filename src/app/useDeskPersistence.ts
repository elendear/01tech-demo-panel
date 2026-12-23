import { useLayoutEffect, useRef, useState } from "react";
import type { Data } from "@/src/domain/data";
import {
  savePreference,
  readView,
  writeView,
  viewKey,
  formKey,
  reviewKey,
  type View,
} from "./storage";

export function useDeskPersistence(view: View) {
  const [failed, setFailed] = useState(false);
  const previous = useRef<View | null>(null);
  useLayoutEffect(() => {
    const last = previous.current;
    if (
      last &&
      (Object.keys(view) as (keyof View)[]).every((k) =>
        Object.is(last[k], view[k]),
      )
    )
      return;
    previous.current = view;
    const { startedAt, guide, color, shift, role, stack } = view;
    const editing = stack.some((p) => p.kind === "Корректировка");
    const reviewing = stack.some((p) => p.kind === "Заявка");
    let ok = writeView(viewKey, startedAt, {
      ...view,
      form: editing ? view.form : undefined,
      comment: reviewing ? view.comment : undefined,
      popup: view.popup === "Поиск" ? "" : view.popup,
    });
    try {
      if (!editing) sessionStorage.removeItem(formKey);
      if (!reviewing) sessionStorage.removeItem(reviewKey);
    } catch {
      ok = false;
    }
    if (
      !last ||
      last.guide !== guide ||
      last.color !== color ||
      last.shift !== shift ||
      last.role !== role
    )
      ok =
        savePreference("progress", { startedAt, guide, color, shift, role }) &&
        ok;
    setFailed(!ok);
  });
  return failed;
}

// Only the mounted panel subscribes to typing. Reload restores its small draft.
export function usePanelDraft<T>(
  key: string,
  initial: T,
  db: Data,
  startedAt: number,
  setError: (failed: boolean) => void,
) {
  const [value, setValue] = useState(() =>
    readView(key, db, startedAt, initial),
  );
  function update(next: T) {
    setValue(next);
    setError(!writeView(key, startedAt, next));
  }
  return [value, update] as const;
}

export function useUnsaved(
  guards: { current: Set<string> },
  kind: string,
  dirty: boolean,
) {
  useLayoutEffect(() => {
    if (!dirty) return;
    guards.current.add(kind);
    return () => {
      guards.current.delete(kind);
    };
  }, [guards, kind, dirty]);
}
