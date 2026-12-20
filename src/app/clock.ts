import { useSyncExternalStore } from "react";

// One scheduler for the mounted desk. Reading time never advances a counter.
export function createClock(startedAt: number) {
  const elapsed = () =>
    Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((fn) => fn());
  let timer: number;
  function subscribe(fn: () => void) {
    if (!listeners.size) {
      timer = window.setInterval(notify, 1000);
      document.addEventListener("visibilitychange", notify);
    }
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
      if (!listeners.size) {
        clearInterval(timer);
        document.removeEventListener("visibilitychange", notify);
      }
    };
  }
  return { elapsed, subscribe };
}
export type Clock = ReturnType<typeof createClock>;
export function useSeconds(clock: Clock) {
  return useSyncExternalStore(clock.subscribe, clock.elapsed);
}
