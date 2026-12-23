import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { readPreference, savePreference } from "@/src/app/storage";
import { Button } from "@/components/ui/button";
import { english } from "@/src/shared/english";

type Language = "ru" | "en";
const Locale = createContext<Language>("ru");
export function useLanguage() {
  return useContext(Locale);
}
const ChangeLanguage = createContext<(lang: Language) => void>(() => {});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = readPreference<string>("language", "");
    if (saved === "ru" || saved === "en") return saved;
    return (
      (navigator.languages.length ? navigator.languages : [navigator.language])
        .map((l) => l.split("-")[0].toLowerCase())
        .find((l) => l === "ru" || l === "en") ?? "ru"
    );
  });
  useLayoutEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  return (
    <Locale.Provider value={language}>
      <ChangeLanguage.Provider value={setLanguage}>
        {children}
      </ChangeLanguage.Provider>
    </Locale.Provider>
  );
}

export function LanguageSwitch() {
  const language = useContext(Locale);
  const change = useContext(ChangeLanguage);
  const next = language === "ru" ? "en" : "ru";
  const label =
    language === "ru" ? "Переключить на английский" : "Switch to Russian";
  return (
    <Button
      type="button"
      variant="ghost"
      className="flat language-switch"
      title={label}
      aria-label={language.toUpperCase() + " · " + label}
      onClick={() => {
        savePreference("language", next);
        change(next);
      }}
    >
      <span key={language}>{language.toUpperCase()}</span>
    </Button>
  );
}

function translate(text: string) {
  if (!text) return text;
  const key = text.replace(/\s+/gu, " ").trim();
  if (Object.hasOwn(english, key)) return english[key];
  const prompt =
    /^Здравствуйте! Помогите, пожалуйста, с вопросом «(.+)»\.$/.exec(text);
  if (prompt) return `Hi! Could you help me with “${translate(prompt[1])}”?`;
  if (text.includes(" · ")) {
    const [label, ...parts] = text.split(" · ");
    // Keep an employee's own reply or note verbatim.
    if (label === "Ответ" || label === "Заметка")
      return translate(label) + " · " + parts.join(" · ");
    return [label, ...parts].map(translate).join(" · ");
  }
  return text
    .replace(/^(x\d+ · )?(\d+) дн\.$/, "$1$2 days")
    .replace(/^Корректировка №(\d+)$/, "Adjustment #$1")
    .replace(/^Заявка №(\d+) обработана$/, "Request #$1 processed");
}
// Stored event text and sort keys keep their original representation.
const euros = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "EUR",
});
const englishDate = new Intl.DateTimeFormat("en-US", {
  month: "2-digit",
  day: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});
function englishText(text: string) {
  if (!text) return text;
  const translated = translate(text);
  if (/^(Ответ|Заметка) · /.test(text)) return translated;
  return translated
    .replace(/€\u00a0(-?[\d\u00a0]+,\d{2})/g, (_, value) =>
      euros.format(Number(value.replaceAll("\u00a0", "").replace(",", "."))),
    )
    .replace(/\b(\d{2})\.(\d{2})\.(\d{4})\b/g, (_, day, month, year) =>
      englishDate.format(Date.UTC(+year, +month - 1, +day)),
    );
}
const identity = (text: string) => text;
export function useTranslate() {
  return useContext(Locale) === "en" ? englishText : identity;
}
