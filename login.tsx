import { useTranslate, LanguageSwitch } from "@/language";
import { useState, type CSSProperties } from "react";
import { Eye, EyeOff, Headset } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ThemeButton } from "./motion";
import "./login.css";

// Public demo only. Never store passwords or use this as an authorization boundary.
const key = "support-demo.signed-in";
export function useDemoSession() {
  const [signedIn, setSignedIn] = useState(() => {
    try {
      return sessionStorage.getItem(key) === "yes";
    } catch {
      return false;
    }
  });
  function change(active: boolean) {
    try {
      if (active) sessionStorage.setItem(key, "yes");
      else sessionStorage.removeItem(key);
    } catch {
      /* The demo can run without storage. */
    }
    setSignedIn(active);
  }
  return { signedIn, change };
}

export function Login({
  dark,
  toggle,
  enter,
}: {
  dark: boolean;
  toggle: () => void;
  enter: () => void;
}) {
  const tr = useTranslate();
  const [shown, show] = useState(false);
  const [error, setError] = useState(false);
  const reveal = shown ? "Скрыть пароль" : "Показать пароль";
  return (
    <div
      className={dark ? "app login dark" : "app login"}
      data-orange="true"
      style={{ "--brand": "#ff681c" } as CSSProperties}
    >
      <div role="banner" className="login-top">
        <div className="row">
          <svg
            width="26"
            height="26"
            viewBox="0 0 32 32"
            fill="var(--brand)"
            aria-hidden="true"
          >
            <path d="M3 3h11v11H3zM18 3h11v11H18zM3 18h11v11H3zM18 18h11v11H18z" />
          </svg>
          All brands
        </div>
        <LanguageSwitch />
        <ThemeButton dark={dark} toggle={toggle} />
      </div>
      <main className="login-main">
        <form
          aria-labelledby="login-title"
          onInput={() => setError(false)}
          onSubmit={(event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            if (
              String(fields.get("email")).trim().toLowerCase() ===
                "igor@example.com" &&
              fields.get("password") === "Demo-4821"
            )
              enter();
            else setError(true);
          }}
        >
          <div className="login-mark">
            <Headset aria-hidden="true" />
          </div>
          <h1 id="login-title">{tr("Вход для сотрудников")}</h1>
          <p>{tr("Панель службы поддержки")}</p>
          <label htmlFor="login-email">{tr("Рабочая почта")}</label>
          <Input
            id="login-email"
            type="email"
            name="email"
            autoComplete="username"
            placeholder={tr("name@example.com")}
            required
          />
          <label htmlFor="login-password">{tr("Пароль")}</label>
          <div className="login-password">
            <Input
              id="login-password"
              name="password"
              autoComplete="current-password"
              type={shown ? "text" : "password"}
              required
              placeholder={tr("Введите пароль")}
              aria-invalid={error}
              aria-describedby={error ? "login-error" : undefined}
            />
            <Button
              type="button"
              className="flat"
              variant="ghost"
              aria-label={tr(reveal)}
              onClick={() => show(!shown)}
            >
              {shown ? <EyeOff /> : <Eye />}
            </Button>
          </div>
          {error && (
            <div role="alert" id="login-error">
              {tr("Неверная почта или пароль. Попробуйте ещё раз.")}
            </div>
          )}
          <Button type="submit" className="primary">
            {tr("Войти")}
          </Button>
        </form>
      </main>
      <footer>{tr("Демоверсия · Используйте только тестовые данные")}</footer>
    </div>
  );
}
