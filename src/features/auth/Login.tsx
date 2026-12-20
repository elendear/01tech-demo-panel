import { useTranslate, LanguageSwitch } from "@/src/shared/language";
import { useState, type CSSProperties } from "react";
import { Eye, EyeOff, Headset, Monitor } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ThemeButton } from "@/src/shared/motion";
import "@/src/styles/login.css";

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

export function isPhone() {
  // Keep the desktop layout usable in narrow windows and at high zoom.
  return (
    /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(navigator.userAgent) ||
    (matchMedia("(pointer: coarse)").matches &&
      Math.min(screen.width, screen.height) < 600)
  );
}

function PhoneNotice() {
  const tr = useTranslate();
  return (
    <section className="phone-notice">
      <div className="login-mark">
        <Monitor aria-hidden="true" />
      </div>
      <h1>{tr("Откройте прототип на компьютере")}</h1>
      <p>
        {tr(
          "Панель поддержки рассчитана на большой экран. На телефоне можно посмотреть видео или прочитать кейс.",
        )}
      </p>
      <a href="/demo.mp4">{tr("Смотреть видео")} · 0:38</a>
      <a href="/case.pdf">{tr("Читать кейс")} · PDF</a>
    </section>
  );
}

export function Login({
  dark,
  toggle,
  phone,
  enter,
}: {
  dark: boolean;
  toggle: () => void;
  phone: boolean;
  enter: () => void;
}) {
  const tr = useTranslate();
  const [shown, show] = useState(false);
  const [errors, setErrors] = useState<{
    email: string;
    password: string;
  } | null>(null);
  function fieldError(input: HTMLInputElement) {
    if (input.name === "email")
      return !input.value.trim()
        ? "Введите рабочую почту."
        : input.validity.typeMismatch
          ? "Проверьте адрес почты."
          : "";
    return input.value ? "" : "Введите пароль.";
  }
  const reveal = shown ? "Скрыть пароль" : "Показать пароль";
  function validate(form: HTMLFormElement) {
    const email = form.elements.namedItem("email") as HTMLInputElement;
    const password = form.elements.namedItem("password") as HTMLInputElement;
    const next = { email: fieldError(email), password: fieldError(password) };
    return { email, password, next };
  }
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
        {phone ? (
          <PhoneNotice />
        ) : (
          <form
            aria-labelledby="login-title"
            noValidate
            onInput={(event) => {
              if (errors) setErrors(validate(event.currentTarget).next);
            }}
            onSubmit={(event) => {
              event.preventDefault();
              const { email, password, next } = validate(event.currentTarget);
              if (!next.email && !next.password) {
                if (
                  email.value.trim().toLowerCase() === "igor@example.com" &&
                  password.value === "Demo-4821"
                )
                  return enter();
                next.password =
                  "Неверная почта или пароль. Попробуйте ещё раз.";
              }
              setErrors(next);
              (next.email ? email : password).focus();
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
              aria-invalid={!!errors?.email}
              aria-describedby={errors?.email ? "email-error" : undefined}
              autoComplete="username"
              placeholder={tr("name@example.com")}
              required
            />
            {errors?.email && (
              <div role="alert" className="field-error" id="email-error">
                {tr(errors.email)}
              </div>
            )}
            <label htmlFor="login-password">{tr("Пароль")}</label>
            <div className="login-password">
              <Input
                id="login-password"
                name="password"
                autoComplete="current-password"
                type={shown ? "text" : "password"}
                required
                placeholder={tr("Введите пароль")}
                aria-invalid={!!errors?.password}
                aria-describedby={errors?.password ? "login-error" : undefined}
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
            {errors?.password && (
              <div role="alert" className="field-error" id="login-error">
                {tr(errors.password)}
              </div>
            )}
            <Button type="submit" className="primary">
              {tr("Войти")}
            </Button>
          </form>
        )}
      </main>
      <footer>
        {tr(
          phone
            ? "Панель службы поддержки"
            : "Демоверсия · Используйте только тестовые данные",
        )}
      </footer>
    </div>
  );
}
