import { useState, useEffect, useRef } from "react";
import { date, Data } from "@/src/domain/data";

export function useActions(
  db: Data,
  set: (db: Data) => void,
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
      setBusy(false);
      if (fail && !again) {
        setFail(false);
        retry.current = () => run(fn, msg, true);
        setToast("Не удалось выполнить действие");
        return;
      }
      const error = fn();
      if (error) {
        setToast(error);
        return;
      }
      setUpdated(date().slice(-5));
      set({ ...db });
      setToast(msg);
    }, 380);
  }

  function clearRetry() {
    retry.current = null;
    setToast("");
  }
  return { toast, setToast, busy, fail, setFail, retry, run, clearRetry };
}
