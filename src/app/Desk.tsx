import React, { useEffect } from "react";
import * as I from "lucide-react";
import { useLanguage, useTranslate } from "@/src/shared/language";
import { type Panel } from "@/src/app/storage";
import {
  GuideBar,
  GuidePanel,
  guideTitle,
} from "@/src/features/onboarding/guide";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { money, Ticket } from "@/src/domain/data";
import { referenceText, Tag } from "@/src/shared/format";
import { Modal, ActionDialog } from "@/src/shared/Dialogs";
import { useDeskModel, DeskContext } from "@/src/app/useDeskModel";
import { updates } from "@/src/app/updates";
import Sidebar from "@/src/app/Sidebar";
import ListPage from "@/src/app/ListPage";
import Header from "@/src/app/Header";
import GlobalSearch from "@/src/features/search/GlobalSearch";
import TicketWorkspace from "@/src/features/tickets/TicketWorkspace";
import OrderPanel from "@/src/features/orders/OrderPanel";
import RequestPanel from "@/src/features/approvals/RequestPanel";
import ClientCard from "@/src/features/clients/ClientCard";
import OperationEditor from "@/src/features/finance/OperationEditor";

export default function Desk({
  dark,
  toggle,
  logout,
}: {
  dark: boolean;
  toggle: () => void;
  logout: () => void;
}) {
  const model = useDeskModel();
  const tr = useTranslate();
  const language = useLanguage();
  const {
    session: { role, color },
    navigation: { page, ticket, visit, stack, back, push },
    actions: { toast, retry, busy, clearRetry },
    activity: { guide, setGuide },
    dialogs: { setPopup, popup, confirm, ask },
    inbox: { unread, unreadTickets, latest, dismissedAt, dismissReply },
    shift: { checkpoint, shift },
    editor: { discard, setDiscard },
  } = model;
  const receivedAt = latest?.unreadReplies[role].receivedAt;
  useEffect(() => {
    if (!receivedAt || receivedAt <= dismissedAt) return;
    const id = setTimeout(
      () => dismissReply(receivedAt),
      Math.max(0, receivedAt + 6000 - Date.now()),
    );
    return () => clearTimeout(id);
  }, [receivedAt, dismissedAt]);
  const showReply = receivedAt > dismissedAt && Date.now() < receivedAt + 6000;
  function replyNotice(t: Ticket) {
    const message = t.feed[t.unreadReplies[role].index];
    return (
      <Button
        key={t.id}
        variant="ghost"
        className="flat reply-notice"
        onClick={() => visit(t)}
      >
        <span className="row">
          <strong>
            {tr("Новое сообщение от")} {t.p.name}
          </strong>
          <code className="end">#{t.id}</code>
        </span>
        <span className="muted">
          {language === "en" ? tr(message.en ?? message.text) : message.text}
        </span>
      </Button>
    );
  }
  function panel({ kind, item: x, tab }: Panel) {
    switch (kind) {
      case "Клиент":
        return <ClientCard client={x} tab={tab!} />;
      case "Ордер":
        return <OrderPanel order={x} />;
      case "Заявка":
        return <RequestPanel request={x} />;
      case "Транзакция": {
        const linked =
          x.orderId &&
          model.data.orders.find((o) => o.id === x.orderId && o.p === x.p);
        return (
          <>
            <h2>
              <span className="identifier">{x.id}</span> · {tr(x.type)}
            </h2>
            <code>{tr(money(x.sum, x.p))}</code> · {tr(x.method)} ·{" "}
            <code>EXT-{x.id}</code>
            {linked && (
              <p>
                <Button
                  variant="link"
                  className="link"
                  onClick={() => push("Ордер", linked)}
                >
                  {linked.id} · {linked.symbol} × {linked.quantity}
                </Button>
              </p>
            )}
            <h3>{tr("Хронология")}</h3>
            <p>
              {tr(x.time)} {tr("· Создана")}
            </p>
            {tr(x.time)} · <Tag value={x.status} />
          </>
        );
      }
      default:
        return null;
    }
  }
  const notice = toast && (
    <div role="status" className="toast" data-timed={!retry.current}>
      {tr(toast)}
      {retry.current && (
        <Button variant="outline" onClick={() => retry.current?.()}>
          {tr("Повторить")}
        </Button>
      )}
    </div>
  );
  return (
    <DeskContext.Provider value={model}>
      <div
        onChangeCapture={() => {
          if (retry.current) {
            clearRetry();
          }
        }}
        data-orange={color === "#ff681c"}
        className={dark ? "app dark" : "app"}
        style={{ "--desk-accent": color } as React.CSSProperties}
      >
        <a
          href="#main-content"
          className="skip"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById("main-content")?.focus();
          }}
        >
          {tr("Перейти к содержимому")}
        </a>
        <Sidebar />
        <div className="body">
          <Header dark={dark} toggle={toggle} logout={logout} />
          {(guide.view === "active" ||
            (guide.view === "welcome" && !page && !ticket)) && (
            <GuideBar
              requests={model.data.requests}
              guide={guide}
              update={setGuide}
              role={role}
              open={() => setPopup(guideTitle)}
            />
          )}
          {ticket ? <TicketWorkspace ticket={ticket} /> : <ListPage />}
        </div>
        {stack.map((p, i) =>
          p.kind === "Корректировка" ? (
            <OperationEditor key={i + p.kind}>
              {i === stack.length - 1 && notice}
            </OperationEditor>
          ) : (
            <Modal
              key={i + p.kind + p.item.id}
              title={p.kind}
              client={p.kind === "Клиент" ? p.item : undefined}
              close={back}
              requestDiscard={
                p.kind === "Заявка"
                  ? () => model.editor.protect(back, p.kind)
                  : undefined
              }
            >
              {panel(p)}
              {i === stack.length - 1 && notice}
            </Modal>
          ),
        )}
        {popup && (
          <Modal
            small={popup !== guideTitle}
            title={popup}
            close={() => setPopup("")}
          >
            {popup === guideTitle ? (
              <GuidePanel
                guide={guide}
                update={setGuide}
                close={() => setPopup("")}
              />
            ) : popup === "Поиск" ? (
              <GlobalSearch />
            ) : (
              <div className="inbox">
                {unreadTickets.map(replyNotice)}
                {unread.map((r) => (
                  <Button
                    variant="outline"
                    key={r.id}
                    onClick={() => {
                      model.commit(() => {
                        r.unread = false;
                        return true;
                      });
                      visit(r.t);
                    }}
                  >
                    №{r.id} · {tr(r.status)} · #{r.t.id}
                  </Button>
                ))}
                {updates.map(({ icon: Icon, title, body }) => (
                  <div className="news" key={title}>
                    <Icon />
                    <div>
                      <b>{tr(title)}</b>
                      <p>{tr(body)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Modal>
        )}
        {discard && (
          <ActionDialog
            title="Закрыть без сохранения?"
            message={tr("Введённые данные будут потеряны.")}
            close={() => setDiscard(null)}
          >
            <Button
              variant="outline"
              onClick={() => {
                setDiscard(null);
                discard.leave();
              }}
            >
              {tr("Сбросить изменения")}
            </Button>
            <Button
              className="primary"
              onClick={() => {
                setDiscard(null);
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLTextAreaElement>(
                      "dialog:last-of-type .decision textarea",
                    )
                    ?.focus(),
                );
              }}
            >
              {tr("Продолжить редактирование")}
            </Button>
          </ActionDialog>
        )}
        {confirm && (
          <ActionDialog
            title="Подтверждение"
            message={referenceText(tr(confirm.text))}
            close={() => ask(null)}
          >
            <Button
              variant="outline"
              onClick={(e) =>
                e.currentTarget
                  .closest("dialog")
                  ?.dispatchEvent(new Event("cancel", { cancelable: true }))
              }
            >
              {tr("Отмена")}
            </Button>
            <Button
              variant="default"
              className={confirm.positive ? "primary positive" : "primary"}
              onClick={() => {
                ask(null);
                confirm.go();
              }}
            >
              {tr(confirm.label)}
            </Button>
          </ActionDialog>
        )}
        {busy && (
          <Modal small title="Выполняем действие…" close={() => {}}>
            <Skeleton className="skeleton short" />
          </Modal>
        )}
        {shift.paused && (
          <ActionDialog
            title="Смена на паузе"
            message={tr(
              "Рабочее время остановлено. Сроки SLA продолжают идти.",
            )}
            close={() => checkpoint(false)}
          >
            <Button className="primary" onClick={() => checkpoint(false)}>
              {tr("Продолжить работу")}
            </Button>
          </ActionDialog>
        )}
        {!stack.length && notice}
        <div role="status" className="reply-alert">
          {showReply &&
            !stack.length &&
            !popup &&
            !confirm &&
            !shift.paused && (
              <>
                {replyNotice(latest)}
                <Button
                  variant="ghost"
                  className="flat dismiss-reply"
                  aria-label={tr("Скрыть уведомление")}
                  onClick={() => dismissReply(Date.now())}
                >
                  <I.X />
                </Button>
              </>
            )}
        </div>
      </div>
    </DeskContext.Provider>
  );
}
