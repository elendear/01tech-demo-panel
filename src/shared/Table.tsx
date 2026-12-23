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

  return (
    <div className="scroll">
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
          {indices.map((i) => {
            const r = rows[i];
            return (
              <TableRow
                data-selected={Boolean(r[0]?.props?.checked)}
                key={i}
                tabIndex={open ? 0 : undefined}
                className={cursor === i ? "cursor" : ""}
                onKeyDown={(e) => {
                  if (
                    !e.nativeEvent.isComposing &&
                    e.nativeEvent.keyCode !== 229 &&
                    (e.key === "Enter" || e.key === " ") &&
                    e.target === e.currentTarget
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
                    {dateCell(typeof v === "string" ? tr(v) : v)}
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
  );
}
function dateCell(value: React.ReactNode) {
  if (
    typeof value !== "string" ||
    !/^\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}$/.test(value)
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
