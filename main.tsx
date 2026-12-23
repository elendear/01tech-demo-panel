import { LanguageProvider, useTranslate } from "@/src/shared/language";
import { readPreference, savePreference } from "@/src/app/storage";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useState, useEffect, useLayoutEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "@/src/styles/guide.css";
import "@/src/styles/theme.css";
import { Login, isPhone, useDemoSession } from "@/src/features/auth/Login";

import "@/components/ui/dropdown.css";
import "@fontsource-variable/inter/index.css";
import "@/src/styles/style.css";
import "@/src/styles/motion.css";

// Keep the full set of desk dialogs together so Escape works from the first click.
const Desk = lazy(() => import("@/src/app/Desk"));

function App() {
  const tr = useTranslate();
  const { signedIn, change } = useDemoSession();
  const [phone] = useState(isPhone);
  const [manualTheme, theme] = useState<boolean | null>(() =>
      readPreference("theme", null),
    ),
    [systemDark, setSystemDark] = useState(
      () => matchMedia("(prefers-color-scheme: dark)").matches,
    ),
    dark = manualTheme ?? systemDark,
    toggle = () => {
      savePreference("theme", !dark);
      theme(!dark);
    };
  useLayoutEffect(() => {
    document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    )!.content = dark ? "#141519" : "#f6f7f9";
  }, [dark]);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setSystemDark(media.matches);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return signedIn && !phone ? (
    <Suspense
      fallback={
        <div className={dark ? "app login dark" : "app login"}>
          <main className="login-main" role="status" style={{ gridRow: 2 }}>
            {tr("Загрузка данных…")}
          </main>
        </div>
      }
    >
      <Desk dark={dark} toggle={toggle} logout={() => change(false)} />
    </Suspense>
  ) : (
    <Login
      dark={dark}
      toggle={toggle}
      phone={phone}
      enter={() => change(true)}
    />
  );
}
createRoot(document.getElementById("root")!).render(
  <TooltipProvider delay={480}>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </TooltipProvider>,
);
