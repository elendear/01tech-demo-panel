import { recordHref } from "@/src/app/routes";
import { useTranslate } from "@/src/shared/language";
import { Checkbox } from "@/components/ui/checkbox";
import { staff, statuses, priorities } from "@/src/domain/data";
import { Table } from "@/src/shared/Table";
import { Tag } from "@/src/shared/format";
import { ClientIdentity } from "@/src/features/clients/ClientIdentity";
import { SlaTimer } from "@/src/features/tickets/SlaTimer";
import { useDesk } from "@/src/app/useDeskModel";

export default function TicketTable() {
  const tr = useTranslate();
  const {
    queueState: {
      cursor,
      sort,
      setSort,
      setCursor,
      visibleChecked,
      queue,
      anchor,
      setChecked,
      checked,
      toggleRow,
    },
    session: { role },
    navigation: { visit },
  } = useDesk();
  return (
    <Table
      cursor={cursor}
      widths={[3.5, 6, 15, 11.5, 8, 9, 9, 11, 10, 8, 9]}
      controlled={sort}
      onSort={(next) => {
        setSort(next);
        setCursor(-1);
      }}
      heads={[
        <Checkbox
          aria-label={tr("Выбрать все")}
          indeterminate={
            visibleChecked.length > 0 && visibleChecked.length < queue.length
          }
          checked={!!queue.length && visibleChecked.length === queue.length}
          disabled={!queue.length}
          onCheckedChange={(selected) => {
            anchor.current = null;
            setChecked(selected ? queue.map((t) => t.id) : []);
          }}
        />,
        "Номер",
        "Тема",
        "Клиент",
        "Счёт",
        "Категория",
        "Приоритет",
        "Статус",
        "Исполнитель",
        "SLA",
        "Обновлён",
      ]}
      rows={queue.map((t) => [
        <Checkbox
          aria-label={tr("Выбрать") + " " + t.id}
          checked={checked.includes(t.id)}
          onClick={(e) => e.stopPropagation()}
          title={tr("Shift + клик — выбрать или снять выделение диапазона")}
          onCheckedChange={(_, details) =>
            toggleRow(t.id, (details.event as MouseEvent).shiftKey)
          }
        />,
        <code className="ticket-number">
          #{t.id}
          {t.unreadReplies?.[role] && (
            <span
              className="unread-dot"
              role="img"
              aria-label={tr("Непрочитанное сообщение")}
              title={tr("Непрочитанное сообщение")}
            />
          )}
        </code>,
        <b className={t.unreadReplies?.[role] ? "unread-title" : undefined}>
          {tr(t.title)}
        </b>,
        <ClientIdentity client={t.p} />,
        t.p.account,
        t.cat,
        <span className={"priority p" + priorities.indexOf(t.priority)}>
          <i />
          {tr(t.priority)}
        </span>,
        <Tag value={statuses[t.s]} />,
        t.a < 0 ? (
          <em>{tr("Не назначен")}</em>
        ) : (
          <span className="person">{tr(staff[t.a])}</span>
        ),
        <SlaTimer ticket={t} />,
        t.updated,
      ])}
      linkColumn={1}
      href={(i) => recordHref(0, "ticket", queue[i].id)}
      open={(i) => visit(queue[i])}
    />
  );
}
