import { useTranslate } from "@/src/shared/language";
import { Button } from "@/components/ui/button";
import { Validation } from "@/components/ui/validation";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/dropdown";
import { date, money, Ticket, Player, Request } from "@/src/domain/data";
import { needsHead, canApplyDirectly } from "@/src/domain/permissions";
import {
  cents,
  parseAmount,
  existing,
  operationError,
  submitOperation,
} from "@/src/domain/finance";
import { useDesk } from "@/src/app/useDeskModel";

export default function OperationEditor() {
  const tr = useTranslate();
  const {
    editor: { form, setForm, edited, setDiscard },
    session: { role },
    data: { db, requests, rounds },
    actions: { run, busy },
    activity: { record, checkTask },
    dialogs: { ask },
    navigation: { setStack, push, stack },
  } = useDesk();
  const { t, type, value, wallet, rid, reason, text, x, days, bonus } = form,
    p: Player = form.p,
    choices: Ticket[] = form.choices,
    n = parseAmount(value),
    fs = type === "Фриспины",
    before = wallet === "cash" ? p.cash : p.bonus,
    after =
      (cents(before) + (fs ? 0 : type === "Списание" ? -cents(n) : cents(n))) /
      100,
    validSum = n > 0 && n <= 1e9 && (!fs || Number.isInteger(n)),
    direct = canApplyDirectly(role, n),
    cta = direct ? "Применить" : "Отправить на апрув",
    dup = existing(requests, rounds, rid),
    roundError = dup
      ? "Корректировка по раунду уже существует"
      : rid && operationError(rounds, tr, p, type, wallet, 0, rid),
    error =
      !roundError && validSum
        ? operationError(rounds, tr, p, type, wallet, n, rid)
        : "",
    terms = bonus ? "x" + x + " · " + days + " дн." : "";
  const update = (k, v) => setForm({ ...form, [k]: v });
  const errors = {
    ticket: !t && "Выберите тикет игрока",
    round: roundError,
    amount: validSum
      ? error
      : !String(value).trim()
        ? fs
          ? "Укажите количество фриспинов."
          : "Введите сумму."
        : fs
          ? "Введите целое число от 1 до 1 000 000 000."
          : /\s/.test(String(value).trim()) && !Number.isFinite(n)
            ? "Разделяйте тысячи по три цифры, например 1 000,00."
            : "Введите сумму от 0,01 до 1 000 000 000 с точностью до сотых.",
    wager:
      bonus &&
      (x === "" || !Number.isFinite(+x) || x < 0) &&
      "Укажите множитель отыгрыша от 0.",
    days:
      bonus &&
      (!Number.isSafeInteger(+days) || days < 1) &&
      "Укажите целое число дней от 1.",
    reason: !reason && "Выберите причину",
    comment:
      !bonus &&
      text.trim().length < 20 &&
      "Введите комментарий от 20 символов.",
  };
  const positive = direct && type !== "Списание";
  const submit = () =>
    ask({
      positive,
      text:
        tr(cta) +
        " · " +
        tr(type) +
        " " +
        (fs ? n + " FS" : money(n, p)) +
        " · " +
        p.name +
        " · " +
        tr(wallet === "cash" ? "Реальный" : "Бонусный") +
        " " +
        tr("кошелёк · #") +
        t.id +
        (terms ? " " + tr(terms) : "") +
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
              wallet,
              reason: [reason, text.trim()].filter(Boolean).join(" · "),
              rid,
              time: date(),
              status: direct ? "Применена" : "Ожидает",
              appliedAt: "",
              decision: "",
              terms,
              unread: false,
            };
            const error = submitOperation(db, role, p, r, tr);
            if (error) return error;
            record(t, direct ? "Операция выполнена" : "Отправлено на апрув", {
              request: r,
              description: "№" + r.id + " · " + type + " · " + r.reason,
            });
            if (!direct) checkTask({ kind: "submit", request: r });
            setStack([]);
          },
          direct ? "Операция выполнена" : "Заявка отправлена на апрув",
        ),
    });
  return (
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
                  choices.map((x) => [x.id, "#" + x.id + " · " + tr(x.title)]),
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
              {tr(bonus ? "Тип бонуса" : "Направление")}
              <Select
                name={bonus ? "Тип бонуса" : "Направление"}
                options={
                  bonus
                    ? ["Фриспины", "Бонусные деньги"]
                    : ["Начисление", "Списание"]
                }
                value={type}
                on={(v) => update("type", v)}
              />
            </label>
            {!bonus && (
              <>
                <label>
                  {tr("Кошелёк")}
                  <Select
                    name="Кошелёк"
                    options={["Реальный", "Бонусный"]}
                    value={wallet === "cash" ? "Реальный" : "Бонусный"}
                    on={(v) =>
                      update("wallet", v === "Реальный" ? "cash" : "bonus")
                    }
                  />
                </label>
                <label>
                  {tr("Раунд")}
                  <Select
                    {...field("round")}
                    searchable
                    name="Раунд"
                    label="Без привязки к раунду"
                    options={rounds.filter((r) => r.p === p).map((r) => r.id)}
                    value={rid}
                    on={(v) => update("rid", v)}
                  />
                  {message("round")}
                </label>
              </>
            )}
            <label>
              {fs ? tr("Количество фриспинов") : tr("Сумма,") + " " + p.unit}
              <Input
                {...field("amount")}
                inputMode={fs ? "numeric" : "decimal"}
                placeholder={tr(fs ? "Например, 20" : "0,00")}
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
          {bonus && (
            <div className="row">
              <label>
                {tr("Множитель отыгрыша, x")}
                <Input
                  {...field("wager")}
                  type="number"
                  value={x}
                  onChange={(e) => update("x", e.target.value)}
                />
                {message("wager")}
              </label>
              <label>
                {tr("Срок, дней")}
                <Input
                  {...field("days")}
                  type="number"
                  value={days}
                  onChange={(e) => update("days", e.target.value)}
                />
                {message("days")}
              </label>
            </div>
          )}
          <label>
            {tr("Причина")}
            <Select
              {...field("reason")}
              name="Причина"
              placeholder="Выберите причину"
              options={[
                "Ошибка выплаты",
                "Ошибка депозита",
                "Компенсация",
                "Лояльность",
                "Другое",
              ]}
              value={reason}
              on={(v) => update("reason", v)}
            />
            {message("reason")}
          </label>
          <label>
            {tr("Комментарий")}{" "}
            {tr(bonus ? "(необязательно)" : "· минимум 20 символов")}
            <Textarea
              {...field("comment")}
              value={text}
              placeholder={tr(
                bonus ? "Комментарий" : "Комментарий от 20 символов",
              )}
              onChange={(e) => update("text", e.target.value)}
            />
            {message("comment")}
          </label>
          {!bonus && text.trim().length < 20 && (
            <small>
              {tr("Осталось ввести символов —")} {20 - text.trim().length}
            </small>
          )}
          <div className="preview" aria-live="polite">
            <b>
              {tr(wallet === "cash" ? "Реальный" : "Бонусный")} {tr("баланс ·")}{" "}
              <span className="identifier">
                {money(before, p)}
                {validSum &&
                  !fs &&
                  !error &&
                  !roundError &&
                  " → " + money(after, p)}
              </span>
            </b>
            {error && !field("amount")["aria-invalid"] && (
              <span className="danger" role="alert">
                {tr(error)}
              </span>
            )}
            {fs && tr("Для расчёта порога 1 FS = € 1")}
            <p>
              {!validSum
                ? tr(
                    fs
                      ? "Укажите количество фриспинов, чтобы узнать, нужно ли согласование."
                      : "Укажите сумму, чтобы узнать, нужно ли согласование.",
                  )
                : error || roundError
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
  );
}
