import React from "react";
import { saveDesk, savePreference, type Snapshot } from "@/src/app/storage";
import { useState, useRef } from "react";

export function useDeskPersistence(
  snapshot: Snapshot,
  legacyDrafts?: Snapshot["draft"],
) {
  const [failed, setFailed] = useState(false);
  const previous = useRef<Snapshot | null>(null);
  React.useLayoutEffect(() => {
    // The database root changes on each domain write. Ignore purely visual state.
    const last = previous.current;
    if (
      last &&
      (Object.keys(snapshot) as (keyof Snapshot)[]).every((k) =>
        Object.is(last[k], snapshot[k]),
      )
    )
      return;
    // Keep the old snapshot intact if migration failed, e.g. due to a full disk.
    if (!last && legacyDrafts && !savePreference("drafts", legacyDrafts)) {
      if (!failed) setFailed(true);
      return;
    }
    previous.current = snapshot;
    const nextFailed = !saveDesk(snapshot);
    if (failed !== nextFailed) setFailed(nextFailed);
  });
  return failed;
}
