import { type Panel } from "@/src/app/storage";
import {
  guideTitle,
  initialGuide,
  tasks,
  completeTask,
  completionMs,
  nextTask,
  type GuideAction,
  type Guide,
} from "@/src/features/onboarding/guide";
import { useState, useEffect } from "react";

export function useGuide(
  saved: Guide | undefined,
  role: number,
  popup: string,
  stack: Panel[],
  setPopup: (key: string) => void,
) {
  const [guide, setGuide] = useState(saved ?? initialGuide);
  function checkTask(action: GuideAction) {
    const task = tasks[guide.index];
    if (guide.view !== "active" || guide.completedAt || role !== task.role)
      return;
    if (task.matches(action)) {
      const completed = completeTask(guide);
      setGuide((current) => (current === guide ? completed : current));
    }
  }
  useEffect(() => {
    if (!guide.completedAt) return;
    // Reloading during the acknowledgement should not repeat the action.
    const remaining = Math.max(
      0,
      guide.completedAt + completionMs - Date.now(),
    );
    const timer = setTimeout(() => {
      const following = nextTask(guide);
      setGuide(following);
      if (following.view === "hidden" && !popup && !stack.length)
        setPopup(guideTitle);
    }, remaining);
    return () => clearTimeout(timer);
  }, [guide, popup, stack]);
  return { guide, setGuide, checkTask };
}
