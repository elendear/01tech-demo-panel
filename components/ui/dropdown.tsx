import { useTranslate } from "@/src/shared/language";
import { useCallback, useState, type ReactNode } from "react";
import { Select as S } from "@base-ui/react/select";
import { Combobox as C } from "@base-ui/react/combobox";
import { Menu } from "@base-ui/react/menu";
import { Check, ChevronDown, Search, LogOut } from "lucide-react";
import "./dropdown.css";

// Keep the popup inside the current native dialog and the themed app.
function usePortal() {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const ref = useCallback((node: HTMLElement | null) => {
    if (node) setContainer(node.closest<HTMLElement>("dialog, .app"));
  }, []);
  // Dialogs sit in the top layer. Use viewport coordinates from the first
  // frame so focusing an option cannot scroll the dialog to an offset popup.
  const inDialog = container instanceof HTMLDialogElement;
  const placement = {
    sideOffset: 5,
    align: "start",
    className: "drop-position",
    positionMethod: inDialog ? "fixed" : "absolute",
  } as const;
  return { ref, container, inDialog, placement };
}

type Props = {
  options: string[];
  value?: string;
  on: (value: string) => void;
  label?: string;
  placeholder?: string;
  name?: string;
  disabled?: boolean;
  searchable?: boolean;
  labels?: Record<string, string>;
  positiveOption?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

export function Select({
  options,
  value = "",
  on,
  placeholder,
  label = placeholder ?? "",
  name,
  disabled,
  searchable,
  labels = {},
  positiveOption,
  "aria-invalid": invalid,
  "aria-describedby": description,
}: Props) {
  const tr = useTranslate();
  const { ref, container, inDialog, placement } = usePortal();
  // A native dialog already isolates its contents. A second backdrop can
  // intercept pointerup and turn a press on a field into a dialog click.
  const modal = !inDialog;
  const items = label ? ["", ...options] : options;
  const display = (x: string) => tr(x ? (labels[x] ?? x) : label);
  const trigger = {
    ref,
    disabled,
    className: "drop-trigger",
    "aria-invalid": invalid,
    "aria-describedby": description,
    "aria-label":
      searchable && value
        ? tr(name || label) + " · " + display(value)
        : tr(name || label || value),
    "data-value": value,
  };
  const content = (
    <>
      <span className={!value && placeholder ? "placeholder" : undefined}>
        {display(value)}
      </span>
      <ChevronDown />
    </>
  );
  const change = (next: string | null) => {
    if (next !== null) on(next);
  };
  if (searchable)
    return (
      <C.Root
        items={items}
        value={value}
        onValueChange={change}
        itemToStringLabel={display}
        autoHighlight
      >
        <C.Trigger {...trigger}>{content}</C.Trigger>
        <C.Portal container={container}>
          <C.Positioner {...placement}>
            <C.Popup aria-label={tr(name || label)} className="drop-popup">
              <div className="drop-search">
                <Search />
                <C.Input
                  spellCheck={false}
                  name={"search-" + (name || label)}
                  autoComplete="off"
                  placeholder={tr("Поиск…")}
                  aria-label={tr("Поиск ·") + " " + tr(name || label)}
                />
              </div>
              <C.Empty className="drop-empty">
                {tr("Ничего не найдено")}
              </C.Empty>
              <C.List className="drop-list">
                {(x: string) => (
                  <C.Item key={x} value={x} className="drop-item">
                    {display(x)}
                    <C.ItemIndicator>
                      <Check />
                    </C.ItemIndicator>
                  </C.Item>
                )}
              </C.List>
            </C.Popup>
          </C.Positioner>
        </C.Portal>
      </C.Root>
    );
  return (
    <S.Root modal={modal} value={value} onValueChange={change}>
      <S.Trigger {...trigger}>{content}</S.Trigger>
      <S.Portal container={container}>
        <S.Positioner
          {...placement}
          role="region"
          aria-label={tr(name || label)}
          alignItemWithTrigger={false}
        >
          <S.Popup className="drop-popup">
            <S.List className="drop-list">
              {items.map((x) => (
                <S.Item
                  key={x}
                  value={x}
                  label={display(x)}
                  className={
                    x === positiveOption ? "drop-item positive" : "drop-item"
                  }
                >
                  <S.ItemText>{display(x)}</S.ItemText>
                  <S.ItemIndicator>
                    <Check />
                  </S.ItemIndicator>
                </S.Item>
              ))}
            </S.List>
          </S.Popup>
        </S.Positioner>
      </S.Portal>
    </S.Root>
  );
}

export function ActionMenu({
  options,
  label = "",
  on,
  value,
  children,
  onLogout,
  positiveOption,
}: Props & { children?: ReactNode; onLogout?: () => void }) {
  const tr = useTranslate();
  const { ref, container, placement } = usePortal();
  return (
    <Menu.Root>
      <Menu.Trigger
        ref={ref}
        aria-label={children ? undefined : tr(label)}

        disabled={!options.length}
        className={children ? "person user" : "drop-trigger"}
      >
        {children || tr(label)}
        <ChevronDown />
      </Menu.Trigger>
      <Menu.Portal container={container}>
        <Menu.Positioner
          {...placement}
          role="region"
          aria-label={tr(label)}
          align={children ? "end" : "start"}
        >
          <Menu.Popup className="drop-popup drop-list">
            {value !== undefined ? (
              <Menu.RadioGroup value={value} onValueChange={on}>
                {options.map((x) => (
                  <Menu.RadioItem
                    closeOnClick
                    key={x}
                    value={x}
                    className="drop-item"
                  >
                    {tr(x)}
                    <Menu.RadioItemIndicator>
                      <Check />
                    </Menu.RadioItemIndicator>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
            ) : (
              options.map((x) => (
                <Menu.Item
                  key={x}
                  className={
                    x === positiveOption ? "drop-item positive" : "drop-item"
                  }
                  onClick={() => on(x)}
                >
                  {tr(x)}
                </Menu.Item>
              ))
            )}
            {onLogout && (
              <>
                <Menu.Separator className="my-1 border-t border-border" />
                <Menu.Item className="drop-item" onClick={onLogout}>
                  {tr("Выйти")} <LogOut />
                </Menu.Item>
              </>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
