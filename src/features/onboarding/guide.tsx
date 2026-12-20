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

function isMissingPayout(r: Request) {
  return (
    r.t.id === 4821 &&
    r.type === "Начисление" &&
    r.wallet === "cash" &&
    r.amount === 640 &&
    (!r.rid || r.rid === "R-884261")
  );
}

type Task = {
  title: string;
  role: number;
  text: string;
  matches: (action: GuideAction) => boolean;
  allowManual?: boolean;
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
    title: "Незачисленный выигрыш",
    matches: (a) => a.kind === "submit" && isMissingPayout(a.request),
    role: 1,
    text: "Marta Kowalska сообщает, что выиграла €640, но деньги на баланс не поступили. Выясните, что произошло, и инициируйте исправление ситуации.",
  },
  {
    title: "Проверка начисления",
    matches: (a) => a.kind === "approve" && isMissingPayout(a.request),
    role: 2,
    text: "Сотрудник поддержки запросил начисление €640 для Marta Kowalska. Проверьте, обоснован ли запрос, и примите решение.",
  },
  {
    title: "Запрос на восстановление доступа",
    matches: (a) => a.kind === "reply" && a.ticket.id === 4819,
    role: 1,
    text: "Erik Lindqvist спрашивает, можно ли снять самоисключение и вернуть доступ к аккаунту. Разберитесь в ситуации и ответьте игроку.",
  },
  {
    title: "Решение по бонусу",
    matches: (a) => a.kind === "reject" && a.request.id === 301,
    role: 3,
    text: "Tomás Rivera не соответствует условиям акции. Рассмотрите заявку на бонус для него и сообщите сотруднику, который её подал, причину своего решения.",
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
    matches: (a) =>
      a.kind === "audit" &&
      a.entry ===
        a.audit.find(
          (l) =>
            l.action === "Заявка одобрена" &&
            l.t.p.id === "P-100482" &&
            l.operation?.wallet === "cash",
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
  guide,
  update,
  role,
  open,
}: GuideProps & {
  role: number;
  open: () => void;
}) {
  const tr = useTranslate();
  const { index, done, view } = guide;
  const task = tasks[index];
  const welcome = view === "welcome";
  const wrongRole = role !== task.role;
  const success = !!guide.completedAt;
  const completed = !success && done.includes(index);
  const bar = useRef<HTMLElement>(null);
  const previousHeight = useRef(0);
  useLayoutEffect(() => {
    const el = bar.current!;
    const from = previousHeight.current;
    const to = el.offsetHeight;
    previousHeight.current = to;
    if (
      !from ||
      from === to ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const resize = el.animate(
      { height: [from + "px", to + "px"] },
      { duration: 320, easing: "ease-in-out" },
    );
    return () => resize.cancel();
  }, [index, view, success, role, tr]);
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
              onClick={() => update({ ...guide, view: "active" })}
            >
              {tr("Начать демо")}
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" className="flat" onClick={next}>
              {tr(completed ? "Дальше" : "Пропустить")}
            </Button>
            {completed ? (
              <Button
                variant="outline"
                onClick={() =>
                  update({ ...guide, done: done.filter((i) => i !== index) })
                }
              >
                {tr("Снять отметку")}
              </Button>
            ) : (
              task.allowManual && (
                <Button
                  className="primary positive"
                  disabled={wrongRole}
                  onClick={() => update(completeTask(guide))}
                >
                  {tr("Готово")}
                </Button>
              )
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
  const count = guide.done.length;
  const finished = count === tasks.length;
  async function copy() {
    try {
      await navigator.clipboard.writeText(guide.feedback);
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
          feedback:
            !guide.feedback.trim() && "Напишите отзыв перед копированием.",
        }}
      >
        {({ field, message, validate }) => (
          <>
            <Textarea
              {...field("feedback")}
              aria-label={tr("Черновик отзыва")}
              placeholder={tr("Ваши впечатления")}
              value={guide.feedback}
              onChange={(e) => {
                setNotice("");
                update({ ...guide, feedback: e.target.value });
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
