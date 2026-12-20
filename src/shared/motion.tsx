import { useLanguage } from "@/src/shared/language";
import { Button } from "@/components/ui/button";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";

export function TabLine({ active }: { active: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const line = ref.current!,
      tabs = line.parentElement!,
      button = tabs.querySelector<HTMLElement>(".active")!;
    const position = () => {
      line.style.transform = `translateX(${button.offsetLeft}px) scaleX(${button.offsetWidth})`;
    };
    position();
    const observer = new ResizeObserver(position);
    for (const child of tabs.querySelectorAll("button"))
      observer.observe(child);
    return () => observer.disconnect();
  }, [active]);
  return <div aria-hidden className="tab-line" ref={ref} />;
}

export function Toolbar({
  open,
  children,
}: {
  open: boolean;
  children: ReactNode;
}) {
  const inner = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = inner.current!;
    const measure = () =>
      el.parentElement!.style.setProperty("--height", el.offsetHeight + "px");
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="expand" inert={!open}>
      <div ref={inner}>{children}</div>
    </div>
  );
}

export function Amount({ value }: { value: string }) {
  const ref = useRef<HTMLElement>(null);
  const previous = useRef(value);
  useLayoutEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    const el = ref.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animation = el.animate(
      [
        { opacity: 0.55, transform: reduce ? "none" : "translateY(4px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: reduce ? 100 : 230, easing: "ease-out" },
    );
    return () => animation.cancel();
  }, [value]);
  return <code ref={ref}>{value}</code>;
}

export function ThemeButton({
  dark,
  toggle,
}: {
  dark: boolean;
  toggle: () => void;
}) {
  const language = useLanguage();
  const hint =
    language === "en"
      ? dark
        ? "Switch to light theme"
        : "Switch to dark theme"
      : dark
        ? "Включить светлую тему"
        : "Включить тёмную тему";
  function switchTheme() {
    const root = document.documentElement;
    root.classList.add("changing-theme");
    flushSync(toggle);
    void root.offsetWidth;
    requestAnimationFrame(() => root.classList.remove("changing-theme"));
  }
  return (
    <Button
      type="button"
      variant="ghost"
      className="end flat theme"
      title={hint}
      aria-label={language === "en" ? "Theme" : "Тема"}
      aria-pressed={dark}
      onClick={switchTheme}
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  );
}
