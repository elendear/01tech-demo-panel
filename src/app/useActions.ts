import { useState, useEffect, useRef } from "react";
import { date } from "@/src/domain/data";

import type { Commit } from "./deskStore";

export function useActions(
  commit: Commit,
  setUpdated: (s: string) => void,
  savedFail: boolean,
) {
  const [toast, setToast] = useState(""),
    [busy, setBusy] = useState(false),
    [fail, setFail] = useState(savedFail);
  const retry = useRef<null | (() => void)>(null);
  useEffect(() => {
    if (toast && !retry.current) {
      const id = setTimeout(() => setToast(""), 3300);
      return () => clearTimeout(id);
    }
  }, [toast]);
  function run(
    fn: () => void | string,
    msg = "Изменения сохранены",
    again = false,
  ) {
    if (busy) return;
    setBusy(true);
    setToast("");
    retry.current = null;
    setTimeout(() => {
      if (fail && !again) {
        setBusy(false);
        setFail(false);
        retry.current = () => run(fn, msg, true);
        setToast("Не удалось выполнить действие");
        return;
      }
      commit(() => {
        setBusy(false);
        const error = fn();
        if (error) {
          setToast(error);
          return false;
        }
        setUpdated(date().slice(-5));
        setToast(msg);
        return true;
      });
    }, 380);
  }

  function clearRetry() {
    retry.current = null;
    setToast("");
  }
  return { toast, setToast, busy, fail, setFail, retry, run, clearRetry };
}
