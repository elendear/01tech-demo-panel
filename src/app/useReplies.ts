import { deliverReplies } from "@/src/features/tickets/clientReplies";
import { useEffect } from "react";
import { date, Ticket, Data } from "@/src/domain/data";

// Deliver on the next deadline, including after a background tab resumes.
export function useReplies(
  db: Data,
  ticket: Ticket | null,
  role: number,
  set: (db: Data) => void,
  setUpdated: (s: string) => void,
) {
  useEffect(() => {
    let timer: number | undefined;
    function sync() {
      clearTimeout(timer);
      const delivered = deliverReplies(db, Date.now());
      const read = ticket?.unreadReplies?.[role];
      if (read) delete ticket!.unreadReplies[role];
      if (delivered || read) set({ ...db });
      if (delivered) setUpdated(date().slice(-5));
      const due = Math.min(
        ...db.tickets.map((t) => t.pendingReplies?.[0]?.due ?? Infinity),
      );
      if (Number.isFinite(due))
        timer = window.setTimeout(sync, Math.max(0, due - Date.now()));
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [db, ticket, role, set, setUpdated]);
}
