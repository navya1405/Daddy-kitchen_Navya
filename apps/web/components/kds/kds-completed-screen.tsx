"use client";

import Link from "next/link";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";

import type { KdsOrderCardDto } from "@repo/shared";

import { KDS_BASE_PATH } from "@/components/kds/kds-routes";
import { useKdsList } from "@/hooks/kds/use-kds-list";

function formatOrderRef(ref: string) {
  return ref.startsWith("#") ? ref : `#${ref}`;
}

function formatClock(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function elapsedSeconds(order: KdsOrderCardDto): number {
  if (!order.confirmedAt || !order.readyAt) return 0;
  const from = new Date(order.confirmedAt).getTime();
  const to = new Date(order.readyAt).getTime();
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.max(0, Math.round((to - from) / 1000));
}

function fmtDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function itemsSummary(items: KdsOrderCardDto["items"]) {
  return items.map((line) => `${line.quantity}× ${line.name}`).join(" · ");
}

export function KdsCompletedScreen() {
  const query = useKdsList({ station: "kitchen", view: "completed" });
  const completed = useMemo(() => query.data?.orders ?? [], [query.data]);

  const stats = useMemo(() => {
    if (completed.length === 0) {
      return { total: 0, avgSec: 0, minSec: 0, maxSec: 0 };
    }
    const parsed = completed.map(elapsedSeconds).filter((s) => s > 0);
    if (parsed.length === 0) {
      return { total: completed.length, avgSec: 0, minSec: 0, maxSec: 0 };
    }
    const sum = parsed.reduce((a, b) => a + b, 0);
    return {
      total: completed.length,
      avgSec: Math.round(sum / parsed.length),
      minSec: Math.min(...parsed),
      maxSec: Math.max(...parsed),
    };
  }, [completed]);

  return (
    <div className="px-4 pb-10 md:px-8 md:pb-14">
      <p className="border-b border-[#EDE4D8] py-4 text-center text-sm font-semibold text-muted-foreground md:text-base">
        Completed Orders — Today&apos;s Shift
        {query.isFetching && !query.isLoading ? " · refreshing" : ""}
      </p>

      {query.isError ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <span>
            {query.error instanceof Error
              ? query.error.message
              : "Could not load completed orders."}
          </span>
          <Button type="button" size="sm" variant="outline" onClick={() => query.refetch()}>
            Retry
          </Button>
        </div>
      ) : null}

      <div className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-[#E5DAC8] bg-[#EDE4D8] md:grid-cols-4">
        {[
          { label: "Completed", value: String(stats.total), color: "text-emerald-700" },
          { label: "Avg Time", value: fmtDuration(stats.avgSec), color: "" },
          { label: "Fastest", value: fmtDuration(stats.minSec), color: "" },
          { label: "Slowest", value: fmtDuration(stats.maxSec), color: "" },
        ].map((cell) => (
          <div
            key={cell.label}
            className="flex flex-col items-center justify-center bg-[#FFF9F2] px-4 py-6 text-center md:border-r md:border-[#EDE4D8] md:last:border-r-0"
          >
            <p className={`text-4xl font-bold tabular-nums ${cell.color}`}>
              {cell.value}
            </p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              {cell.label}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-8 overflow-x-auto rounded-2xl border border-[#E5DAC8]">
        <table className="min-w-[800px] w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#EDE4D4]">
              {[
                "",
                "Order ID",
                "Items",
                "Fulfilment",
                "Accepted",
                "Ready",
                "Elapsed",
                "View",
              ].map((head) => (
                <th
                  key={`h-${head || "chk"}`}
                  className="px-4 py-3 text-xs font-bold uppercase tracking-[0.12em]"
                >
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {completed.map((row, index) => (
              <tr
                key={row.id}
                className={index % 2 === 0 ? "bg-[#FFF9F3]" : "bg-[#FDF5EC]"}
              >
                <td className="px-4 py-3 text-emerald-600">✓</td>
                <td className="px-4 py-3 font-bold">
                  {formatOrderRef(row.displayReference)}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {itemsSummary(row.items)}
                </td>
                <td className="px-4 py-3 capitalize">{row.fulfillmentType}</td>
                <td className="px-4 py-3 tabular-nums">
                  {formatClock(row.confirmedAt)}
                </td>
                <td className="px-4 py-3 tabular-nums">
                  {formatClock(row.readyAt)}
                </td>
                <td className="px-4 py-3 font-semibold text-emerald-700 tabular-nums">
                  {fmtDuration(elapsedSeconds(row))}
                </td>
                <td className="px-4 py-3">
                  <Button asChild size="sm" variant="outline" className="rounded-full">
                    <Link href={`${KDS_BASE_PATH}/completed/${row.id}`}>
                      View →
                    </Link>
                  </Button>
                </td>
              </tr>
            ))}
            {!query.isLoading && completed.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-6 text-center text-sm text-muted-foreground"
                >
                  No completed orders yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
