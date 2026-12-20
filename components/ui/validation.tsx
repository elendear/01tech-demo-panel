import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslate } from "@/src/shared/language";

type Errors = Record<string, string | false | undefined>;

export function Validation<K extends string>({
  errors,
  children,
}: {
  errors: Record<K, Errors[string]>;
  children: (validation: {
    field: (name: K) => {
      "aria-invalid": boolean;
      "aria-describedby"?: string;
    };
    message: (name: K) => ReactNode;
    validate: () => boolean;
  }) => ReactNode;
}) {
  const tr = useTranslate();
  const prefix = useId();
  const [attempt, setAttempt] = useState(0);
  const pendingFocus = useRef<string | null>(null);
  const id = (name: K) => prefix + "-" + name;

  // Focus only on a failed submission, never while the user is typing.
  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    document
      .querySelector<HTMLElement>(
        `[aria-describedby~="${pendingFocus.current}"]`,
      )
      ?.focus();
    pendingFocus.current = null;
  }, [attempt]);

  return children({
    validate() {
      const first = (Object.keys(errors) as K[]).find((key) => errors[key]);
      if (!first) {
        setAttempt(0);
        return true;
      }
      pendingFocus.current = id(first);
      setAttempt((n) => n + 1);
      return false;
    },
    field(name) {
      const invalid = !!attempt && !!errors[name];
      return {
        "aria-invalid": invalid,
        "aria-describedby": invalid ? id(name) : undefined,
      };
    },
    message(name) {
      const error = errors[name];
      return attempt && error ? (
        <span className="field-error" role="alert" id={id(name)}>
          {tr(error)}
        </span>
      ) : null;
    },
  });
}
