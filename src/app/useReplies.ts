import { deliverReplies } from "@/src/features/tickets/clientReplies";
import type { Commit } from "./deskStore";
import { useEffect } from "react";
import { date, Ticket, Data } from "@/src/domain/data";

// Deliver on the next deadline, including after a background tab resumes.
export function useReplies(
  db: Data,
  ticket: Ticket | null,
  role: number,
  commit: Commit,
  setUpdated: (s: string) => void,
  revision: number,
) {
  useEffect(() => {
    let timer: number | undefined;
    let active = true;
    function sync() {
      clearTimeout(timer);
      const due = Math.min(
        ...db.tickets.map((t) => t.pendingReplies?.[0]?.due ?? Infinity),
      );
      if (ticket?.unreadReplies?.[role] || due <= Date.now()) {
        commit(() => {
          if (!active) return false;
          const delivered = deliverReplies(db, Date.now());
          const read = ticket?.unreadReplies?.[role];
          if (read) delete ticket!.unreadReplies[role];
          if (delivered) setUpdated(date().slice(-5));
          return delivered || !!read;
        });
      } else if (Number.isFinite(due))
        timer = window.setTimeout(sync, Math.max(0, due - Date.now()));
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [db, ticket, role, commit, setUpdated, revision]);
}
