import React from "react";
import * as I from "lucide-react";
import { useLanguage, useTranslate } from "@/src/shared/language";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/dropdown";
import { staff, statuses, priorities, money, Ticket } from "@/src/domain/data";
import { positions } from "@/src/domain/portfolio";
import { canManageTeam } from "@/src/domain/permissions";
import { referenceText, Tag, ClientHeading } from "@/src/shared/format";
import { sections } from "@/src/app/navigation";
import { ClientSummary } from "@/src/features/clients/ClientSummary";
import { SlaTimer } from "@/src/features/tickets/SlaTimer";
import { useDesk } from "@/src/app/useDeskModel";
import { Composer } from "./Composer";

export default function TicketWorkspace({ ticket: t }: { ticket: Ticket }) {
  const tr = useTranslate();
  const {
    queueState: { order },
    session: { role },
    data: { db, orders, tickets, requests },
    activity: { change },
    navigation: { push, returnTo, focus, visit },
  } = useDesk();
  const language = useLanguage();
  React.useLayoutEffect(() => {
    document
      .querySelector<HTMLElement>(".workspace h1")
      ?.focus({ preventScroll: true });
  }, [t]);
  const p = t.p,
    i = order.indexOf(t),
    rs = orders.filter((r) => r.p === p),
    tx = db.tx.filter((x) => x.p === p);
  const block = (n, body) => (
    <section>
      <Button
        variant="ghost"
        className="flat full"
        onClick={() => push("Клиент", p, n)}
      >
        {tr(
          n === 4 ? "Ограничения" : n === 5 ? "Связанные тикеты" : sections[n],
        )}
      </Button>
      {body}
    </section>
  );
  return (
    <div role="main" className="workspace" key={t.id}>
      <article>
        <section>
          <div className="row">
            <Button
              variant="ghost"
              className="flat"
              onClick={() => {
                returnTo.current = t.id;
                focus(null);
              }}
            >
              {tr("Очередь")}
            </Button>
            <code>#{t.id}</code>
            <Button
              variant="ghost"
              className="end flat"
              aria-label={tr("Предыдущий")}
              disabled={!i}
              onClick={() => visit(order[i - 1])}
            >
              <I.ChevronLeft />
            </Button>
            <Button
              variant="ghost"
              className="flat"
              aria-label={tr("Следующий")}
              disabled={i === order.length - 1}
              onClick={() => visit(order[i + 1])}
            >
              <I.ChevronRight />
            </Button>
          </div>
          <h1 id="main-content" tabIndex={-1}>
            {tr(t.title)}
          </h1>
          <div className="row wraprow">
            {p.blocked ? (
              <Tag value={statuses[t.s]} />
            ) : (
              <Select
                options={statuses}
                name="Статус тикета"
                positiveOption="Решён"
                value={statuses[t.s]}
                on={(v) => change([t], v)}
              />
            )}
            <span className={"priority p" + priorities.indexOf(t.priority)}>
              <i />
              {tr(t.priority)}
            </span>
            <span>{tr(t.cat)}</span>
            {canManageTeam(role) && !p.blocked ? (
              <Select
                options={staff}
                searchable
                name="Исполнитель"
                label="Не назначен"
                value={staff[t.a]}
                on={(v) => change([t], v, true)}
              />
            ) : (
              <>
                <span className="person">
                  <I.UserRound />
                  {tr(staff[t.a] || "Не назначен")}
                </span>
                {!p.blocked && role !== t.a && (
                  <Button
                    variant="outline"
                    onClick={() => change([t], staff[role], true)}
                  >
                    {tr("На себя")}
                  </Button>
                )}
              </>
            )}{" "}
            <span className="person">SLA {<SlaTimer ticket={t} />}</span>
          </div>
        </section>
        <div
          className="feed"
          role="log"
          aria-label={tr("Переписка")}
          ref={(el) => {
            if (el && el.dataset.len !== String(t.feed.length)) {
              el.scrollTop = el.scrollHeight;
              el.dataset.len = String(t.feed.length);
            }
          }}
        >
          {t.feed.map((m, i) => (
            <div className={"msg " + m.kind} key={i}>
              <div className="row">
                <b>{tr(m.who)}</b>
                {m.kind === "note" && tr("Внутренняя заметка")}
                <time>{tr(m.time)}</time>
              </div>
              {(m.kind === "client" || m.kind === "system"
                ? language === "en" && m.en
                  ? tr(m.en)
                  : tr(m.text)
                : m.text
              )
                .split(/(O-\d+|TX-\d+|№\d+)/)
                .map((part, k) => {
                  let item =
                    rs.find((r) => r.id === part) ||
                    tx.find((x) => x.id === part) ||
                    requests.find((x) => "№" + x.id === part);
                  return item ? (
                    <Button
                      variant="link"
                      className="link identifier"
                      key={k}
                      onClick={() =>
                        push(
                          part.startsWith("O")
                            ? "Ордер"
                            : part.startsWith("№")
                              ? "Заявка"
                              : "Транзакция",
                          item,
                        )
                      }
                    >
                      {part}
                    </Button>
                  ) : (
                    referenceText(part)
                  );
                })}
            </div>
          ))}
          {!!t.pendingReplies?.length && (
            <span className="muted typing">
              {p.name} {tr("печатает…")}
            </span>
          )}
        </div>
        <Composer ticket={t} links={[...rs, ...tx].map((x) => x.id)} />
      </article>
      <aside>
        <section>
          <ClientHeading client={p} />
          {<ClientSummary client={p} />}
          <Button
            variant="link"
            className="link"
            onClick={() => push("Клиент", p)}
          >
            {tr("Открыть полную карточку")}
          </Button>
        </section>
        {block(
          3,
          <code>
            {positions(p)
              .map((x) => x.symbol + " × " + x.quantity)
              .join(" · ")}
          </code>,
        )}
        {block(
          4,
          tr(p.blocked ? "Блокировка" : "Лимит пополнения · € 2 000 / месяц"),
        )}
        {block(
          2,
          rs.slice(0, 5).map((r) => (
            <Button
              variant="ghost"
              title={tr(r.anomaly || r.status)}
              className={"flat full " + (r.anomaly ? "danger" : "")}
              key={r.id}
              onClick={() => push("Ордер", r)}
            >
              {r.anomaly && (
                <>
                  <I.TriangleAlert />
                  <span className="sr">{tr(r.anomaly)}</span>
                </>
              )}
              <span>
                <span className="identifier">{r.id}</span> · {r.symbol} ×{" "}
                {r.quantity}
              </span>
              <code className="end">{tr(money(r.gross, p))}</code>
            </Button>
          )),
        )}
        {block(
          1,
          tx.slice(0, 5).map((x) => (
            <Button
              variant="ghost"
              key={x.id}
              className="flat full"
              onClick={() => push("Транзакция", x)}
            >
              <span>
                <span className="identifier">{x.id}</span> · {tr(x.type)}
              </span>
              <code className="end">{tr(money(x.sum, p))}</code>
            </Button>
          )),
        )}
        {block(
          5,
          tickets
            .filter((x) => x.p === p && x !== t)
            .map((x) => (
              <Button
                variant="link"
                key={x.id}
                className="link"
                onClick={() => visit(x)}
              >
                <span>
                  <span className="identifier">#{x.id}</span> {tr(x.title)}
                </span>
              </Button>
            )),
        )}
        {block(
          6,
          p.notes.some((x) => x.pinned) ? (
            p.notes
              .filter((x) => x.pinned)
              .map((x, i) => (
                <p className="pinned-note" key={i}>
                  <I.Pin aria-label={tr("Закреплено")} />
                  <span>{referenceText(tr(x.text))}</span>
                </p>
              ))
          ) : (
            <span className="muted">{tr("Нет закреплённых заметок")}</span>
          ),
        )}
      </aside>
    </div>
  );
}
