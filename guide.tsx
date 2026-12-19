import { useTranslate } from "@/language";
import { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  ClipboardList,
  Copy,
  ListChecks,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { roles } from "./data";
import "./guide.css";

export const guideTitle = "Задания демо";
export const tasks = [
  {
    title: "Начало смены",
    role: 1,
    text: "В начале смены выберите самое срочное из доступных обращений без исполнителя и возьмите его в работу.",
  },
  {
    title: "Незачисленный выигрыш",
    role: 1,
    text: "Marta Kowalska сообщает, что выиграла €640, но деньги на баланс не поступили. Выясните, что произошло, и инициируйте исправление ситуации.",
  },
  {
    title: "Проверка начисления",
    role: 2,
    text: "Сотрудник поддержки запросил начисление €640 для Marta Kowalska. Проверьте, обоснован ли запрос, и примите решение.",
  },
  {
    title: "Запрос на восстановление доступа",
    role: 1,
    text: "Erik Lindqvist спрашивает, можно ли снять самоисключение и вернуть доступ к аккаунту. Разберитесь в ситуации и ответьте игроку.",
  },
  {
    title: "Решение по бонусу",
    role: 3,
    text: "Tomás Rivera не соответствует условиям акции. Рассмотрите заявку на бонус для него и сообщите сотруднику, который её подал, причину своего решения.",
  },
  {
    title: "Распределение обращений",
    role: 2,
    text: "Передайте Игорю Петрову за одну операцию все обращения без исполнителя, которые можно назначить сотруднику.",
  },
  {
    title: "История операции",
    role: 3,
    text: "Кто запросил и кто одобрил последнюю корректировку баланса Marta Kowalska? Назовите сумму операции и номер связанного обращения.",
  },
];

export type Guide = {
  view: "welcome" | "active" | "hidden";
  index: number;
  done: number[];
  feedback: string;
};

export const initialGuide: Guide = {
  view: "welcome",
  index: 0,
  done: [],
  feedback: "",
};

type GuideProps = { guide: Guide; update: (guide: Guide) => void };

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
  const completed = done.includes(index);
  function next(mark: boolean) {
    const checked = mark ? [...done, index] : done;
    const nextIndex = tasks.findIndex(
      (_, i) => i > index && !checked.includes(i),
    );
    update({
      ...guide,
      done: checked,
      index: nextIndex < 0 ? index : nextIndex,
      view: nextIndex < 0 ? "hidden" : "active",
    });
    if (nextIndex < 0) open();
  }
  const hide = () => update({ ...guide, view: "hidden" });
  return (
    <section className="guide-bar" aria-label={tr("Демонстрация")}>
      {welcome ? (
        <span className="guide-icon">
          <ListChecks />
        </span>
      ) : (
        <Button
          className="flat guide-position"
          variant="ghost"
          onClick={open}
          title={tr("Все задания")}
          aria-label={`${index + 1} / ${tasks.length} · ${tr("Все задания")}`}
        >
          <ClipboardList />
          {index + 1} / {tasks.length}
        </Button>
      )}
      <div className="guide-copy" aria-live="polite">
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
      <div className="guide-actions">
        {welcome ? (
          <>
            <Button className="flat" variant="ghost" onClick={hide}>
              {tr("Пропустить")}
            </Button>
            <Button
              className="primary"
              onClick={() => update({ ...guide, view: "active" })}
            >
              {tr("Начать демо")} <ArrowRight />
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="ghost"
              className="flat"
              onClick={() => next(false)}
            >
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
              <Button
                className="primary positive"
                disabled={wrongRole}
                onClick={() => next(true)}
              >
                <Check /> {tr("Готово")}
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
                update({ ...guide, index: i, view: "active" });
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
              <ChevronRight />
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
      <Textarea
        aria-label={tr("Черновик отзыва")}
        placeholder={tr("Ваши впечатления")}
        value={guide.feedback}
        onChange={(e) => {
          setNotice("");
          update({ ...guide, feedback: e.target.value });
        }}
      />
      <small>
        {tr(
          "Черновик хранится только в этом браузере до сброса демо. Отправьте отзыв тому, кто пригласил вас на тестирование.",
        )}
      </small>
      <div className="guide-actions">
        <small role="status">{tr(notice)}</small>
        <Button
          variant="outline"
          disabled={!guide.feedback.trim()}
          onClick={copy}
        >
          <Copy />
          {tr("Скопировать отзыв")}
        </Button>
      </div>
    </div>
  );
}
