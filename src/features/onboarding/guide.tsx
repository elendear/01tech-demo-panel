import { feedbackKey, readPreference, savePreference } from "@/src/app/storage";
import { useTranslate } from "@/src/shared/language";
import { useLayoutEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { Validation } from "@/components/ui/validation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { roles, type Data, type Request, type Ticket } from "@/src/domain/data";
import "@/src/styles/guide.css";

export const guideTitle = "Задания демо";
export const completionMs = 1650;
type Log = Data["audit"][number];
export type GuideAction =
  | {
      kind: "assign";
      tickets: Ticket[];
      available: Ticket[];
      assignee: number;
      bulk: boolean;
    }
  | { kind: "submit" | "approve" | "reject"; request: Request }
  | { kind: "reply"; ticket: Ticket }
  | { kind: "audit"; entry: Log; audit: Log[] };

function isMissingSettlement(r: Request) {
  return (
    r.t.id === 4821 &&
    r.type === "Начисление" &&
    r.amount === 640 &&
    r.orderId === "O-884261"
  );
}

type Task = {
  title: string;
  role: number;
  text: string;
  matches: (action: GuideAction) => boolean;
  allowManual?: boolean;
  repeatable?: boolean;
};

export const tasks: Task[] = [
  {
    title: "Начало смены",
    matches: (a) =>
      a.kind === "assign" &&
      a.assignee === 1 &&
      a.tickets.length === 1 &&
      a.available.includes(a.tickets[0]) &&
      a.available.every((t) => t.sla >= a.tickets[0].sla),
    role: 1,
    text: "В начале смены выберите самое срочное из доступных обращений без исполнителя и возьмите его в работу.",
  },
  {
    title: "Расчёты по сделке",
    matches: (a) => a.kind === "submit" && isMissingSettlement(a.request),
    role: 1,
    text: "Marta Kowalska не получила €640 после продажи акций SAP. Сверьте исполненный ордер со счётом и запросите корректировку по ордеру.",
  },
  {
    title: "Проверка начисления",
    matches: (a) => a.kind === "approve" && isMissingSettlement(a.request),
    role: 2,
    text: "Сотрудник поддержки запросил начисление €640 для Marta Kowalska. Проверьте, обоснован ли запрос, и примите решение.",
  },
  {
    title: "Запрос на восстановление доступа",
    repeatable: true,
    matches: (a) => a.kind === "reply" && a.ticket.id === 4819,
    role: 1,
    text: "Erik Lindqvist хочет снять блокировку счёта. Проверьте ограничения и подскажите клиенту, какой документ запросили.",
  },
  {
    title: "Спорная комиссия",
    matches: (a) => a.kind === "reject" && a.request.id === 301,
    role: 3,
    text: "Комиссия за обслуживание счёта Tomás Rivera соответствует тарифу Pro. Рассмотрите запрос на возврат и объясните решение сотруднику.",
  },
  {
    title: "Распределение обращений",
    matches: (a) =>
      a.kind === "assign" &&
      a.bulk &&
      a.assignee === 1 &&
      a.available.length > 0 &&
      a.tickets.length === a.available.length &&
      a.available.every((t) => a.tickets.includes(t)),
    role: 2,
    text: "Передайте Игорю Петрову за одну операцию все обращения без исполнителя, которые можно назначить сотруднику.",
  },
  {
    title: "История операции",
    allowManual: true,
    repeatable: true,
    matches: (a) =>
      a.kind === "audit" &&
      a.entry ===
        a.audit.find(
          (l) =>
            l.action === "Заявка одобрена" &&
            l.t.p.id === "C-100482" &&
            l.operation?.orderId === "O-884261",
        ),
    role: 3,
    text: "Кто запросил и кто одобрил последнюю корректировку баланса Marta Kowalska? Назовите сумму операции и номер связанного обращения.",
  },
];

export type Guide = {
  view: "welcome" | "active" | "hidden";
  index: number;
  done: number[];
  completedAt?: number;
  feedback: string;
};

export const initialGuide: Guide = {
  view: "welcome",
  index: 0,
  done: [],
  feedback: "",
};

type GuideProps = { guide: Guide; update: (guide: Guide) => void };

export function completeTask(guide: Guide): Guide {
  if (guide.view !== "active" || guide.done.includes(guide.index)) return guide;
  return {
    ...guide,
    done: [...guide.done, guide.index],
    completedAt: Date.now(),
  };
}

export function nextTask(guide: Guide): Guide {
  const index = tasks.findIndex(
    (_, i) => i > guide.index && !guide.done.includes(i),
  );
  return {
    ...guide,
    completedAt: undefined,
    index: index < 0 ? guide.index : index,
    view: index < 0 ? "hidden" : "active",
  };
}

export function GuideBar({
  requests,
  guide,
  update,
  role,
  open,
}: GuideProps & {
  role: number;
  open: () => void;
  requests: Request[];
}) {
  const tr = useTranslate();
  const { index, done, view } = guide;
  const task = tasks[index];
  const welcome = view === "welcome";
  const wrongRole = role !== task.role;
  const success = !!guide.completedAt;
  const completed = !success && done.includes(index);
  const bar = useRef<HTMLElement>(null);
  const starting = useRef(false);
  useLayoutEffect(() => {
    if (!welcome && starting.current) {
      starting.current = false;
      bar.current?.querySelector<HTMLButtonElement>(".guide-position")?.focus();
    }
  }, [welcome]);
  useLayoutEffect(() => {
    const copy = bar.current?.querySelector(".guide-copy");
    if (
      !copy ||
      success ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const reveal = copy.animate(
      [
        { opacity: 0, transform: "translateY(4px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 180, easing: "ease-out" },
    );
    return () => reveal.cancel();
  }, [index, view, success]);
  const recorded = requests.some(
    (r) =>
      (index === 1 && r.owner === 1 && isMissingSettlement(r)) ||
      (index === 2 && isMissingSettlement(r) && r.status === "Одобрена") ||
      (index === 4 && r.id === 301 && r.status === "Отклонена"),
  );
  function next() {
    const following = nextTask(guide);
    update(following);
    if (following.view === "hidden") open();
  }
  const hide = () => update({ ...guide, view: "hidden" });
  return (
    <section
      ref={bar}
      className="guide-bar"
      data-success={success}
      style={
        { "--completion-time": completionMs + "ms" } as React.CSSProperties
      }
      aria-label={tr("Демонстрация")}
    >
      {!welcome && (
        <Button
          className="flat guide-position"
          variant="ghost"
          onClick={open}
          title={tr("Все задания")}
          aria-label={`${index + 1} / ${tasks.length} · ${tr("Все задания")}`}
        >
          {index + 1} / {tasks.length}
        </Button>
      )}
      <div
        className="guide-copy"
        aria-live="polite"
        aria-atomic="true"
        aria-hidden={success}
      >
        {welcome ? (
          <>
            <strong>{tr("Знакомство с панелью поддержки")}</strong>
            <p>
              {tr(
                "Пройдите 7 заданий в разных ролях. В разделе «Задания демо» можно записать впечатления и вернуться к пропущенным заданиям.",
              )}
            </p>
          </>
        ) : (
          <>
            <strong>{tr(task.title)}</strong>
            <span className={wrongRole ? "guide-required" : "guide-role"}>
              {wrongRole
                ? tr("Нажмите на имя справа вверху и выберите «") +
                  tr(roles[task.role]) +
                  "»"
                : tr(roles[role])}
            </span>
            <p>{tr(task.text)}</p>
          </>
        )}
      </div>
      <div className="guide-success" role="status">
        {success && tr("Задание выполнено")}
      </div>
      <div className="guide-actions" inert={success}>
        {welcome ? (
          <>
            <Button className="flat" variant="ghost" onClick={hide}>
              {tr("Пропустить")}
            </Button>
            <Button
              className="primary"
              onClick={() => {
                starting.current = true;
                update({ ...guide, view: "active" });
              }}
            >
              {tr("Начать демо")}
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" className="flat" onClick={next}>
              {tr(completed ? "Дальше" : "Пропустить")}
            </Button>
            {completed
              ? task.repeatable && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      update({
                        ...guide,
                        done: done.filter((i) => i !== index),
                      })
                    }
                  >
                    {tr("Снять отметку")}
                  </Button>
                )
              : (task.allowManual || recorded) && (
                  <Button
                    className="primary positive"
                    disabled={wrongRole}
                    onClick={() => update(completeTask(guide))}
                  >
                    {tr(recorded ? "Зачесть по истории" : "Готово")}
                  </Button>
                )}
            <Button
              variant="ghost"
              className="flat"
              size="icon"
              title={tr("Свернуть задание")}
              aria-label={tr("Свернуть задание")}
              onClick={hide}
            >
              <X />
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

export function GuidePanel({
  guide,
  update,
  close,
}: GuideProps & { close: () => void }) {
  const tr = useTranslate();
  const [notice, setNotice] = useState("");
  const [feedback, setFeedback] = useState(() =>
    readPreference("feedback", guide.feedback),
  );
  useLayoutEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key === feedbackKey && e.newValue !== null)
        setFeedback(readPreference("feedback", ""));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const count = guide.done.length;
  const finished = count === tasks.length;
  async function copy() {
    try {
      await navigator.clipboard.writeText(feedback);
      setNotice("Отзыв скопирован");
    } catch {
      setNotice("Выделите текст отзыва и скопируйте вручную.");
    }
  }
  return (
    <div className="guide-panel">
      <strong>
        {finished
          ? tr("Все задания выполнены. Спасибо!")
          : tr("Выполнено") + " " + count + " " + tr("из") + " " + tasks.length}
      </strong>
      <div className="guide-track" aria-hidden="true">
        {tasks.map((task, i) => (
          <span
            key={task.title}
            className={guide.done.includes(i) ? "done" : ""}
          />
        ))}
      </div>
      <p>
        {tr(
          "Чтобы сменить роль, нажмите на имя сотрудника в правом верхнем углу. Входить заново не нужно.",
        )}
      </p>
      <div className="guide-list">
        {tasks.map((task, i) => {
          const done = guide.done.includes(i);
          return (
            <Button
              key={task.title}
              variant="ghost"
              className="flat"
              aria-current={
                guide.view === "active" && guide.index === i
                  ? "step"
                  : undefined
              }
              onClick={() => {
                update({
                  ...guide,
                  index: i,
                  view: "active",
                  completedAt: undefined,
                });
                close();
              }}
            >
              <span className={done ? "done" : ""}>
                {done ? (
                  <>
                    <Check />
                    <span className="sr">{tr("Выполнено")}</span>
                  </>
                ) : (
                  String(i + 1).padStart(2, "0")
                )}
              </span>
              <span>
                {tr(task.title)}
                <small>{tr(roles[task.role])}</small>
              </span>
            </Button>
          );
        })}
      </div>
      <h3>{tr("Как прошла работа?")}</h3>
      <p>
        {tr(
          "Было ли понятно, с чего начать и что изменилось после каждого действия? Что пришлось долго искать? Чего не хватало и что хотелось бы упростить?",
        )}
      </p>
      <p>
        {tr(
          "Если задание не получилось, расскажите, где остановились и чего ожидали.",
        )}
      </p>
      <Validation
        errors={{
          feedback: !feedback.trim() && "Напишите отзыв перед копированием.",
        }}
      >
        {({ field, message, validate }) => (
          <>
            <Textarea
              {...field("feedback")}
              name="demo-feedback"
              autoComplete="off"
              aria-label={tr("Черновик отзыва")}
              placeholder={tr("Ваши впечатления…")}
              value={feedback}
              onChange={(e) => {
                setFeedback(e.target.value);
                setNotice(
                  savePreference("feedback", e.target.value)
                    ? ""
                    : "Не удалось сохранить отзыв. Скопируйте его перед закрытием.",
                );
              }}
            />
            {message("feedback")}
            <small>
              {tr(
                "Черновик хранится только в этом браузере до сброса демо. Отправьте отзыв тому, кто пригласил вас на тестирование.",
              )}
            </small>
            <div className="guide-actions">
              <small role="status">{tr(notice)}</small>
              <Button
                variant="outline"
                onClick={() => {
                  if (validate()) void copy();
                }}
              >
                {tr("Скопировать отзыв")}
              </Button>
            </div>
          </>
        )}
      </Validation>
    </div>
  );
}
