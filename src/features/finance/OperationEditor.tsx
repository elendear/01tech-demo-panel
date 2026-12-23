import { useTranslate } from "@/src/shared/language";
import { Button } from "@/components/ui/button";
import { Validation } from "@/components/ui/validation";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/dropdown";
import { date, money, Ticket, Client, Request } from "@/src/domain/data";
import { needsHead, canApplyDirectly } from "@/src/domain/permissions";
import {
  cents,
  parseAmount,
  existing,
  operationError,
  submitOperation,
} from "@/src/domain/finance";
import { useDesk } from "@/src/app/useDeskModel";

import type { ReactNode } from "react";
import { Modal } from "@/src/shared/Dialogs";
import { formKey } from "@/src/app/storage";
import { usePanelDraft, useUnsaved } from "@/src/app/useDeskPersistence";
import { editorValues } from "./operationForm";

export default function OperationEditor({ children }: { children: ReactNode }) {
  const tr = useTranslate();
  const {
    editor: { form: initial, startedAt, setDiscard, unsaved },
    composer: { setDraftError },
    session: { role },
    data: { db, requests, orders },
    actions: { run, busy },
    activity: { record, checkTask },
    dialogs: { ask },
    navigation: { setStack, push, stack, back },
  } = useDesk();
  const [form, setForm] = usePanelDraft(
    formKey,
    initial,
    db,
    startedAt,
    setDraftError,
  );
  const edited = form.original
    ? editorValues(form) !== form.original
    : Boolean(form.text || form.value || form.reason || form.orderId);
  useUnsaved(unsaved, "Корректировка", edited);
  const { t, type, value, orderId, reason, text } = form,
    p: Client = form.p,
    choices: Ticket[] = form.choices,
    n = parseAmount(value),
    before = p.cash,
    after =
      (cents(before) + (type === "Списание" ? -cents(n) : cents(n))) / 100,
    validSum = n > 0 && n <= 1e9,
    direct = canApplyDirectly(role, n),
    cta = direct ? "Применить" : "Отправить на согласование",
    dup = existing(requests, orders, orderId),
    orderError = dup
      ? "Корректировка по ордеру уже существует"
      : orderId && operationError(orders, tr, p, type, 0, orderId),
    error =
      !orderError && validSum
        ? operationError(orders, tr, p, type, n, orderId)
        : "";
  const clientOrders = orders.filter((r) => r.p === p);
  const update = (k, v) => setForm({ ...form, [k]: v });
  const errors = {
    ticket: !t && "Выберите тикет клиента",
    order: orderError,
    amount: validSum
      ? error
      : !String(value).trim()
        ? "Введите сумму."
        : /\s/.test(String(value).trim()) && !Number.isFinite(n)
          ? "Разделяйте тысячи по три цифры, например 1 000,00."
          : "Введите сумму от 0,01 до 1 000 000 000 с точностью до сотых.",
    reason: !reason && "Выберите причину",
    comment: text.trim().length < 20 && "Введите комментарий от 20 символов.",
  };
  const positive = direct && type !== "Списание";
  const submit = () =>
    ask({
      positive,
      label: direct
        ? type === "Списание"
          ? "Списать средства"
          : "Зачислить средства"
        : "Отправить заявку",
      text:
        tr(cta) +
        " · " +
        tr(type) +
        " " +
        tr(money(n, p)) +
        " · " +
        p.name +
        " · " +
        p.account +
        " · #" +
        t.id +
        "?",
      go: () =>
        run(
          () => {
            const r: Request = {
              id: db.requests[0].id + 1,
              t,
              amount: n,
              owner: role,
              type,
              reason: [reason, text.trim()].filter(Boolean).join(" · "),
              orderId,
              time: date(),
              status: direct ? "Применена" : "Ожидает",
              appliedAt: "",
              decision: "",
              unread: false,
            };
            const error = submitOperation(db, role, p, r, tr);
            if (error) return error;
            record(
              t,
              direct ? "Операция выполнена" : "Отправлено на согласование",
              {
                request: r,
                description: "№" + r.id + " · " + type + " · " + r.reason,
              },
            );
            if (!direct) checkTask({ kind: "submit", request: r });
            setStack([]);
          },
          direct ? "Операция выполнена" : "Заявка отправлена на согласование",
        ),
    });
  return (
    <Modal
      title="Корректировка"
      close={back}
      requestDiscard={edited ? () => setDiscard({ leave: back }) : undefined}
    >
      <Validation errors={errors}>
        {({ field, message, validate }) => (
          <form
            className="form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (!busy && !p.blocked && validate()) submit();
            }}
          >
            <h2>
              {p.name} ·{" "}
              <span className="identifier">
                {form.chooseTicket ? p.id : "#" + t.id}
              </span>
            </h2>
            {form.chooseTicket && (
              <label>
                {tr("Тикет")}
                <Select
                  {...field("ticket")}
                  name="Тикет"
                  placeholder="Выберите обращение"
                  value={t ? String(t.id) : ""}
                  options={choices.map((x) => String(x.id))}
                  labels={Object.fromEntries(
                    choices.map((x) => [
                      x.id,
                      "#" + x.id + " · " + tr(x.title),
                    ]),
                  )}
                  on={(id) =>
                    update(
                      "t",
                      choices.find((x) => x.id === Number(id)),
                    )
                  }
                />
                {message("ticket")}
              </label>
            )}
            <div className="fields">
              <label>
                {tr("Направление")}
                <Select
                  name="Направление"
                  options={["Начисление", "Списание"]}
                  value={type}
                  on={(v) => update("type", v)}
                />
              </label>
              <label>
                {tr("Ордер")}
                <Select
                  {...field("order")}
                  searchable
                  name="Ордер"
                  label="Без привязки к ордеру"
                  options={clientOrders.map((r) => r.id)}
                  labels={Object.fromEntries(
                    clientOrders.map((r) => [
                      r.id,
                      r.id + " · " + r.symbol + " × " + r.quantity,
                    ]),
                  )}
                  value={orderId}
                  on={(v) => update("orderId", v)}
                />
                {message("order")}
              </label>

              <label>
                {tr("Сумма,") + " " + p.unit}
                <Input
                  name="amount"
                  autoComplete="off"
                  {...field("amount")}
                  inputMode="decimal"
                  placeholder={tr("0,00") + "…"}
                  value={value}
                  onChange={(e) => update("value", e.target.value)}
                />
                {message("amount")}
              </label>
              {dup && (
                <Button
                  type="button"
                  variant="link"
                  className="link"
                  onClick={() => {
                    const leave = () => push("Заявка", dup);
                    if (edited && stack.length > 1) setDiscard({ leave });
                    else leave();
                  }}
                >
                  {tr("Уже есть корректировка №")}
                  {dup.id}
                </Button>
              )}
            </div>
            <label>
              {tr("Причина")}
              <Select
                {...field("reason")}
                name="Причина"
                placeholder="Выберите причину"
                options={[
                  "Ошибка расчётов",
                  "Ошибка пополнения",
                  "Компенсация",
                  "Возврат комиссии",
                  "Другое",
                ]}
                value={reason}
                on={(v) => update("reason", v)}
              />
              {message("reason")}
            </label>
            <label>
              {tr("Комментарий")} {tr("· минимум 20 символов")}
              <Textarea
                name="adjustment-comment"
                autoComplete="off"
                {...field("comment")}
                value={text}
                placeholder={tr("Комментарий от 20 символов") + "…"}
                onChange={(e) => update("text", e.target.value)}
              />
              {message("comment")}
            </label>
            {text.trim().length < 20 && (
              <small>
                {tr("Осталось ввести символов —")} {20 - text.trim().length}
              </small>
            )}
            <div className="preview" aria-live="polite">
              <b>
                {tr("Доступно")} ·{" "}
                <span className="identifier">
                  {tr(money(before, p))}
                  {validSum &&
                    !error &&
                    !orderError &&
                    " → " + tr(money(after, p))}
                </span>
              </b>
              {error && !field("amount")["aria-invalid"] && (
                <span className="danger" role="alert">
                  {tr(error)}
                </span>
              )}
              <p>
                {!validSum
                  ? tr("Укажите сумму, чтобы узнать, нужно ли согласование.")
                  : error || orderError
                    ? ""
                    : direct
                      ? tr("Будет применено сразу")
                      : tr("Требуется согласование ·") +
                        " " +
                        (needsHead(n) ? "Head" : tr("Тимлид"))}
              </p>
            </div>
            <Button
              variant="default"
              className={positive ? "primary positive" : "primary"}
              type="submit"
            >
              {tr(cta)}
            </Button>
          </form>
        )}
      </Validation>
      {children}
    </Modal>
  );
}
