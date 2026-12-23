import { useTranslate } from "@/src/shared/language";
import { Button } from "@/components/ui/button";
import { Validation } from "@/components/ui/validation";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { staff, roles, Request } from "@/src/domain/data";
import { approvalBlock, approvalStatus } from "@/src/domain/permissions";
import { amount, operationError, reviewRequest } from "@/src/domain/finance";
import { Tag } from "@/src/shared/format";
import { Reconciliation } from "@/src/features/orders/Reconciliation";
import { useDesk } from "@/src/app/useDeskModel";

import { reviewKey } from "@/src/app/storage";
import { usePanelDraft, useUnsaved } from "@/src/app/useDeskPersistence";

export default function RequestPanel({ request: r }: { request: Request }) {
  const tr = useTranslate();
  const {
    data: { orders, db },
    session: { role },
    dialogs: { ask },
    actions: { run },
    editor: { comment: initial, startedAt, unsaved, protect },
    composer: { setDraftError },
    activity: { record, checkTask },
    navigation: { setStack, visit, push, stack },
  } = useDesk();
  const [comment, setComment] = usePanelDraft(
    reviewKey,
    initial,
    db,
    startedAt,
    setDraftError,
  );
  useUnsaved(unsaved, "Заявка", r.status === "Ожидает" && !!comment.trim());
  const rd = orders.find((x) => x.id === r.orderId),
    why = approvalBlock(role, r);
  const approvalError =
    why || operationError(orders, tr, r.t.p, r.type, r.amount, r.orderId);
  const decide = (yes: boolean) =>
    ask({
      label: yes ? "Одобрить заявку" : "Отклонить заявку",
      positive: yes,
      text:
        tr(yes ? "Одобрить" : "Отклонить") +
        " " +
        tr("заявку №") +
        r.id +
        " · " +
        r.t.p.name +
        " · " +
        tr(r.type) +
        " " +
        tr(amount(r)) +
        "?",
      go: () =>
        run(
          () => {
            const error = reviewRequest(db, role, r, yes, comment, tr);
            if (error) return error;
            record(r.t, yes ? "Заявка одобрена" : "Заявка отклонена", {
              request: r,
              description: "№" + r.id + (comment ? " · " + comment : ""),
            });
            checkTask({ kind: yes ? "approve" : "reject", request: r });
            setStack([]);
          },
          "Заявка №" + r.id + " обработана",
        ),
    });
  return (
    <>
      <h2>
        <span className="identifier">№{r.id}</span> · {tr(r.type)} ·{" "}
        <span className="identifier">{tr(amount(r))}</span>
      </h2>
      <Tag value={approvalStatus(role, r)} />
      <p>
        {r.t.p.name} · {r.t.p.id} · {tr(r.time)}
      </p>
      <p>
        {tr("Брокерский счёт")} · {r.t.p.account}
      </p>
      <p>
        {tr(staff[r.owner])} · {tr(roles[r.owner])}
      </p>
      <p>{tr(r.reason)}</p>
      <Button
        variant="link"
        className="link"
        onClick={() => {
          const go = () => visit(r.t);
          if (!protect(go)) go();
        }}
      >
        <span>
          {tr("Тикет")} <span className="identifier">#{r.t.id}</span> ·{" "}
          {tr(r.t.title)}
        </span>
      </Button>
      {rd && (
        <>
          <Button
            variant="link"
            className="link order-ref"
            onClick={() => {
              const go = () => push("Ордер", rd);
              if (stack.length === 1 || !protect(go)) go();
            }}
          >
            <span className="identifier">{rd.id}</span>
          </Button>
          {<Reconciliation order={rd} />}
        </>
      )}
      {r.status === "Ожидает" ? (
        <Validation
          key={r.id}
          errors={{
            comment: !comment.trim() && "Укажите причину отклонения",
          }}
        >
          {({ field, message, validate }) => (
            <>
              <label className="decision">
                {tr("Комментарий · обязателен при отклонении")}
                <Textarea
                  name="review-comment"
                  autoComplete="off"
                  {...field("comment")}
                  disabled={!!why}
                  placeholder={tr("Объясните решение") + "…"}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                {message("comment")}
              </label>
              {approvalError && (
                <Alert variant="destructive" className="alert">
                  {tr(approvalError)}
                </Alert>
              )}
              <div className="row">
                <Button
                  variant="default"
                  title={tr(approvalError)}
                  className="primary positive"
                  disabled={!!approvalError}
                  onClick={() => decide(true)}
                >
                  {tr("Одобрить")}
                </Button>
                <Button
                  variant="outline"
                  title={tr(why)}
                  disabled={!!why}
                  onClick={() => {
                    if (validate()) decide(false);
                  }}
                >
                  {tr("Отклонить")}
                </Button>
              </div>
            </>
          )}
        </Validation>
      ) : (
        <p>{tr(r.decision)}</p>
      )}
    </>
  );
}
