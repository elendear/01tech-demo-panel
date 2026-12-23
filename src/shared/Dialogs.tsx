import React from "react";
import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { guideTitle } from "@/src/features/onboarding/guide";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useRef, ReactNode } from "react";
import { Client } from "@/src/domain/data";
import { ClientHeading } from "@/src/shared/format";

export function Modal({
  children,
  title,
  close,
  requestDiscard = undefined as (() => void | boolean) | undefined,
  small = false,
  client = undefined as Client | undefined,
}) {
  const tr = useTranslate();
  const ref = useRef<HTMLDialogElement>(null);
  const backdropPress = useRef(false);
  const pending = title === "Выполняем действие…";
  async function dismiss() {
    const el = ref.current!;
    if (pending) return;
    if (requestDiscard && requestDiscard() !== false) return;
    if (el.dataset.closing) {
      // Route a second Escape to the panel underneath during the exit.
      const previous = el.previousElementSibling;
      if (previous instanceof HTMLDialogElement && previous.open)
        previous.dispatchEvent(new Event("cancel", { cancelable: true }));
      return;
    }
    el.dataset.closing = "true";
    await Promise.allSettled(el.getAnimations().map((a) => a.finished));
    if (el.isConnected) close();
  }
  React.useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    if (title === "Поиск") el.querySelector("input")?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={tr(title)}
      className={small ? "small" : ""}
      data-instant={title === "Поиск" || title === guideTitle || pending}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onPointerDownCapture={(e) => {
        backdropPress.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (
          backdropPress.current &&
          e.target === e.currentTarget &&
          !e.currentTarget.dataset.closing
        )
          dismiss();
      }}
    >
      <ScrollArea className="modal-scroll">
        <div
          className="wrap"
          onKeyDownCapture={(e) => {
            if (ref.current?.dataset.closing && e.key !== "Escape")
              e.preventDefault();
          }}
        >
          <div className="row bar">
            {!pending && !small && (
              <Button
                variant="ghost"
                className="flat"
                onClick={dismiss}
                aria-label={tr("Назад")}
              >
                <I.ArrowLeft />
              </Button>
            )}
            {client ? <ClientHeading client={client} /> : <h2>{tr(title)}</h2>}
            {!pending && (
              <Button
                variant="ghost"
                className="end flat"
                aria-label={tr("Закрыть")}
                onClick={dismiss}
              >
                <I.X />
              </Button>
            )}
          </div>
          {children}
        </div>
      </ScrollArea>
    </dialog>
  );
}
export function ActionDialog({
  title,
  message,
  close,
  children,
}: {
  title: string;
  message: ReactNode;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <Modal small title={title} close={close}>
      <p className="confirm-body">{message}</p>
      <div className="row confirm-actions">{children}</div>
    </Modal>
  );
}
