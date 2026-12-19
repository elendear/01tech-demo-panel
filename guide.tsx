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
    <section className="guide-bar" aria-label="Демонстрация">
      {welcome ? (
        <span className="guide-icon">
          <ListChecks />
        </span>
      ) : (
        <Button
          className="flat guide-position"
          variant="ghost"
          onClick={open}
          title="Все задания"
          aria-label={`${index + 1} / ${tasks.length} · Все задания`}
        >
          <ClipboardList />
          {index + 1} / {tasks.length}
        </Button>
      )}
      <div className="guide-copy" aria-live="polite">
        {welcome ? (
          <>
            <strong>Знакомство с панелью поддержки</strong>
            <p>
              Пройдите 7 заданий в разных ролях. В разделе «Задания демо» можно
              записать впечатления и вернуться к пропущенным заданиям.
            </p>
          </>
        ) : (
          <>
            <strong>{task.title}</strong>
            <span className={wrongRole ? "guide-required" : "guide-role"}>
              {wrongRole
                ? "Нажмите на имя справа вверху и выберите «" +
                  roles[task.role] +
                  "»"
                : roles[role]}
            </span>
            <p>{task.text}</p>
          </>
        )}
      </div>
      <div className="guide-actions">
        {welcome ? (
          <>
            <Button className="flat" variant="ghost" onClick={hide}>
              Пропустить
            </Button>
            <Button
              className="primary"
              onClick={() => update({ ...guide, view: "active" })}
            >
              Начать демо <ArrowRight />
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="ghost"
              className="flat"
              onClick={() => next(false)}
            >
              {completed ? "Дальше" : "Пропустить"}
            </Button>
            {completed ? (
              <Button
                variant="outline"
                onClick={() =>
                  update({ ...guide, done: done.filter((i) => i !== index) })
                }
              >
                Снять отметку
              </Button>
            ) : (
              <Button
                className="primary positive"
                disabled={wrongRole}
                onClick={() => next(true)}
              >
                <Check /> Готово
              </Button>
            )}
            <Button
              variant="ghost"
              className="flat"
              size="icon"
              title="Свернуть задание"
              aria-label="Свернуть задание"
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
          ? "Все задания выполнены. Спасибо!"
          : "Выполнено " + count + " из " + tasks.length}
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
        Чтобы сменить роль, нажмите на имя сотрудника в правом верхнем углу.
        Входить заново не нужно.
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
                    <span className="sr">Выполнено</span>
                  </>
                ) : (
                  String(i + 1).padStart(2, "0")
                )}
              </span>
              <span>
                {task.title}
                <small>{roles[task.role]}</small>
              </span>
              <ChevronRight />
            </Button>
          );
        })}
      </div>
      <h3>Как прошла работа?</h3>
      <p>
        Было ли понятно, с чего начать и что изменилось после каждого действия?
        Что пришлось долго искать? Чего не хватало и что хотелось бы упростить?
      </p>
      <p>
        Если задание не получилось, расскажите, где остановились и чего ожидали.
      </p>
      <Textarea
        aria-label="Черновик отзыва"
        placeholder="Ваши впечатления"
        value={guide.feedback}
        onChange={(e) => {
          setNotice("");
          update({ ...guide, feedback: e.target.value });
        }}
      />
      <small>
        Черновик хранится только в этом браузере до сброса демо. Отправьте отзыв
        тому, кто пригласил вас на тестирование.
      </small>
      <div className="guide-actions">
        <small role="status">{notice}</small>
        <Button
          variant="outline"
          disabled={!guide.feedback.trim()}
          onClick={copy}
        >
          <Copy />
          Скопировать отзыв
        </Button>
      </div>
    </div>
  );
}
