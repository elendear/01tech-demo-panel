import React from "react";
import * as I from "lucide-react";
import { useTranslate } from "@/src/shared/language";
import { readPreference, savePreference, type Sort } from "@/src/app/storage";
import { Button } from "@/components/ui/button";
import {
  Table as DataTable,
  TableBody,
  TableHeader,
  TableHead,
  TableCell,
  TableRow,
} from "@/components/ui/table";
import { useState } from "react";
import { referenceText } from "@/src/shared/format";

import { compare, type Cell } from "./sort";

export function Table({
  widths = undefined as number[] | undefined,
  values = undefined as Cell[][] | undefined,
  controlled = undefined as Sort | undefined,
  onSort = undefined as ((s: Sort) => void) | undefined,
  heads,
  amountColumn = -1 as number | number[],
  rows,
  href = undefined as undefined | ((index: number) => string),
  linkColumn = 0,
  pagination = undefined as
    undefined | { page: number; onPage: (page: number) => void },
  renderRow = undefined as undefined | ((item: any) => React.ReactNode[]),
  open = null as null | ((i: number) => void),
  cursor = -1,
}) {
  const tr = useTranslate();
  const numeric = Array.isArray(amountColumn) ? amountColumn : [amountColumn];
  const sortKey =
    "sort." + heads.filter((x: unknown) => typeof x === "string").join("|");
  const [local, updateLocal] = useState<Sort>(() =>
    readPreference(sortKey, { column: -1, direction: 1 }),
  );
  function setLocal(next: Sort) {
    savePreference(sortKey, next);
    updateLocal(next);
  }
  const { column, direction } = controlled ?? local;
  const indices = rows.map((_, i) => i);
  if (!controlled && column >= 0)
    indices.sort((a, b) =>
      compare(
        (values ?? rows)[a][column],
        (values ?? rows)[b][column],
        direction,
      ),
    );

  const [active, setActive] = useState(0);
  const scroll = React.useRef<HTMLDivElement>(null);
  const size = 25;
  const last = Math.max(1, Math.ceil(indices.length / size));
  const page = Math.min(last, pagination?.page ?? 1);
  const start = (page - 1) * size;
  const visible = pagination ? indices.slice(start, start + size) : indices;
  React.useLayoutEffect(() => {
    if (pagination && page !== pagination.page) pagination.onPage(page);
  }, [page, pagination]);
  React.useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
    setActive(0);
  }, [page, column, direction]);
  return (
    <>
      <div className="scroll" ref={scroll}>
        <DataTable>
          {widths && (
            <colgroup>
              {widths.map((width, i) => (
                <col key={i} style={{ width: width + "%" }} />
              ))}
            </colgroup>
          )}
          <TableHeader>
            <TableRow>
              {heads.map((h, i) => (
                <TableHead
                  key={i}
                  scope="col"
                  className={numeric.includes(i) ? "numeric" : undefined}
                  aria-sort={
                    column === i
                      ? direction === 1
                        ? "ascending"
                        : "descending"
                      : undefined
                  }
                >
                  {typeof h === "string" ? (
                    <Button
                      variant="ghost"
                      className="sort flat"
                      title={tr("Сортировать по") + " " + tr(h)}
                      onClick={(e) => {
                        pagination?.onPage(1);
                        (onSort ?? setLocal)({
                          column: i,
                          direction: i === column && direction === 1 ? -1 : 1,
                        });
                        e.currentTarget.closest(".scroll")!.scrollTop = 0;
                      }}
                    >
                      {tr(h)}
                      {i === column ? (
                        direction === 1 ? (
                          <I.ChevronUp />
                        ) : (
                          <I.ChevronDown />
                        )
                      ) : (
                        <I.ChevronsUpDown />
                      )}
                    </Button>
                  ) : (
                    h
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((i, pos) => {
              const r = renderRow ? renderRow(rows[i]) : rows[i];
              return (
                <TableRow
                  data-selected={Boolean(r[0]?.props?.checked)}
                  key={i}
                  tabIndex={open ? (pagination && href ? -1 : 0) : undefined}
                  onFocus={() => {
                    if (pagination) setActive(pos);
                  }}
                  className={cursor === i ? "cursor" : ""}
                  onKeyDown={(e) => {
                    if (pagination && !e.altKey && !e.ctrlKey && !e.metaKey) {
                      const target = {
                        ArrowUp: pos - 1,
                        ArrowDown: pos + 1,
                        Home: 0,
                        End: visible.length - 1,
                      }[e.key];
                      if (target !== undefined) {
                        e.preventDefault();
                        const row =
                          e.currentTarget.closest("tbody")?.rows[
                            Math.min(visible.length - 1, Math.max(0, target))
                          ];
                        (
                          row?.querySelector<HTMLAnchorElement>(
                            ".record-link",
                          ) ?? row
                        )?.focus({ preventScroll: true });
                        row?.scrollIntoView({ block: "nearest" });
                        return;
                      }
                    }
                    if (
                      !e.nativeEvent.isComposing &&
                      e.nativeEvent.keyCode !== 229 &&
                      (e.key === "Enter" || e.key === " ") &&
                      (e.target === e.currentTarget ||
                        (pagination && e.key === " "))
                    ) {
                      e.preventDefault();
                      e.stopPropagation();
                      open?.(i);
                    }
                  }}
                  onClick={() => open?.(i)}
                >
                  {r.map((v, j) => (
                    <TableCell
                      key={j}
                      className={
                        numeric.includes(j)
                          ? "numeric"
                          : typeof v === "number"
                            ? "identifier"
                            : undefined
                      }
                    >
                      {href && j === linkColumn ? (
                        <a
                          className="record-link"
                          tabIndex={
                            pagination &&
                            pos === Math.min(active, visible.length - 1)
                              ? 0
                              : -1
                          }
                          aria-keyshortcuts={
                            pagination
                              ? "ArrowUp ArrowDown Home End"
                              : undefined
                          }
                          href={href(i)}
                          onClick={(e) => {
                            if (
                              e.button ||
                              e.ctrlKey ||
                              e.metaKey ||
                              e.altKey ||
                              e.shiftKey
                            )
                              e.stopPropagation();
                            else e.preventDefault();
                          }}
                        >
                          {dateCell(typeof v === "string" ? tr(v) : v)}
                        </a>
                      ) : (
                        dateCell(typeof v === "string" ? tr(v) : v)
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </DataTable>
        {!rows.length && (
          <div className="empty" role="status">
            <I.SearchX />
            <b>{tr("Нет записей")}</b>
            <span>{tr("Проверьте запрос и фильтры.")}</span>
          </div>
        )}
      </div>
      {pagination && last > 1 && (
        <footer className="row pagination">
          <span role="status">
            {start + 1}–{start + visible.length} {tr("из")} {indices.length}
          </span>
          <Button
            variant="outline"
            disabled={page === 1}
            onClick={() => pagination.onPage(page - 1)}
          >
            {tr("Предыдущая страница")}
          </Button>
          <Button
            variant="outline"
            disabled={page === last}
            onClick={() => pagination.onPage(page + 1)}
          >
            {tr("Следующая страница")}
          </Button>
        </footer>
      )}
    </>
  );
}
function dateCell(value: React.ReactNode) {
  if (
    typeof value !== "string" ||
    !/^\d{2}[./]\d{2}[./]\d{4} \d{2}:\d{2}$/.test(value)
  )
    return typeof value === "string" ? referenceText(value) : value;
  const [day, hour] = value.split(" ");
  return (
    <time className="timestamp">
      {day}
      <small>{hour}</small>
    </time>
  );
}
