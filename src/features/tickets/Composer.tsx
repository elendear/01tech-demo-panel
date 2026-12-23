import { useTranslate } from "@/src/shared/language";
import { scheduleReply, templates } from "@/src/features/tickets/clientReplies";
import { Button } from "@/components/ui/button";
import { Validation } from "@/components/ui/validation";
import { Textarea } from "@/components/ui/textarea";
import { ActionMenu } from "@/components/ui/dropdown";
import { useSyncExternalStore } from "react";
import { useDesk } from "@/src/app/useDeskModel";
import type { Ticket } from "@/src/domain/data";

export function Composer({
  ticket: t,
  links,
}: {
  ticket: Ticket;
  links: string[];
}) {
  const tr = useTranslate();
  const {
    session: { role },
    composer: { note, setNote, drafts, setDraftError },
    data: { db },
    actions: { run, busy },
    activity: { record, checkTask },
  } = useDesk();
  const key = role + ":" + (t.id * 2 + Number(note)),
    text = useSyncExternalStore(drafts.subscribe, () => drafts.read(key)),
    write = (v: string) => setDraftError(!drafts.write(key, v));
  function submitDraft() {
    if (!text.trim()) return;
    run(() => {
      record(t, note ? "Заметка" : "Ответ", text, note ? "note" : "reply");
      if (!note) {
        scheduleReply(db, t, text, role);
        checkTask({ kind: "reply", ticket: t });
      }
      write("");
    });
  }
  return (
    <section>
      <div className="row">
        {["Ответ клиенту", "Внутренняя заметка"].map((x, i) => (
          <Button
            variant="ghost"
            key={x}
            aria-pressed={+note === i}
            className={+note === i ? "chosen" : "flat"}
            onClick={() => setNote(!!i)}
          >
            {tr(x)}
          </Button>
        ))}
      </div>
      <Validation
        key={key}
        errors={{
          draft:
            !text.trim() &&
            (note ? "Введите текст заметки." : "Напишите ответ клиенту."),
        }}
      >
        {({ field, message, validate }) => (
          <>
            <Textarea
              name={note ? "internal-note" : "reply"}
              autoComplete="off"
              {...field("draft")}
              aria-label={tr(note ? "Внутренняя заметка" : "Ответ клиенту")}
              className={note ? "note" : ""}
              value={text}
              placeholder={
                tr(
                  note
                    ? "Видно только сотрудникам"
                    : "Enter — отправить, Shift+Enter — новая строка",
                ) + "…"
              }
              onChange={(e) => write(e.target.value)}
              onKeyDown={(e) => {
                if (
                  note ||
                  e.key !== "Enter" ||
                  e.shiftKey ||
                  e.ctrlKey ||
                  e.altKey ||
                  e.metaKey ||
                  e.nativeEvent.isComposing ||
                  e.nativeEvent.keyCode === 229
                )
                  return;
                e.preventDefault();
                if (!e.repeat && !busy && validate()) submitDraft();
              }}
            />
            {message("draft")}
            <div className="row">
              <ActionMenu
                label="Шаблоны"
                options={templates}
                on={(v) => write(text + tr(v))}
              />
              <ActionMenu
                label="Добавить ссылку"
                options={links}
                on={(v) => write(text + " " + v + " ")}
              />
              <Button
                variant="default"
                className={note ? "primary positive end" : "primary end"}
                disabled={busy}
                onClick={() => {
                  if (validate()) submitDraft();
                }}
              >
                {tr(note ? "Сохранить" : "Отправить")}
              </Button>
            </div>
          </>
        )}
      </Validation>
    </section>
  );
}
