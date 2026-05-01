"use client";

import Link from "next/link";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";

import {
  slugFromDisplayRef,
  formatOrderRef,
} from "@/components/kds/kds-mock-data";
import { KDS_BASE_PATH } from "@/components/kds/kds-routes";

import { useKdsWorkspace } from "@/components/kds/kds-workspace-context";

function parseElapsed(total: string): number {
  const [min, sec] = total.split(":").map(Number);
  if (
    typeof min !== "number" ||
    typeof sec !== "number" ||
    Number.isNaN(min) ||
    Number.isNaN(sec)
  ) {
    return 0;
  }
  return min * 60 + sec;
}

function fmtDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function KdsCompletedScreen() {
  const { completed } = useKdsWorkspace();

  const stats = useMemo(() => {
    if (completed.length === 0) {
      return { total: 0, avgSec: 0, minSec: 0, maxSec: 0 };
    }
    const parsed = completed.map((row) => parseElapsed(row.elapsedLabel));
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
      </p>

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
                className={
                  index % 2 === 0 ? "bg-[#FFF9F3]" : "bg-[#FDF5EC]"
                }
              >
                <td className="px-4 py-3 text-emerald-600">✓</td>
                <td className="px-4 py-3 font-bold">{formatOrderRef(row.displayRef)}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {row.itemsSummary}
                </td>
                <td className="px-4 py-3">{row.fulfilment}</td>
                <td className="px-4 py-3 tabular-nums">{row.acceptedTime}</td>
                <td className="px-4 py-3 tabular-nums">{row.readyTime}</td>
                <td className="px-4 py-3 font-semibold text-emerald-700 tabular-nums">
                  {row.elapsedLabel}
                </td>
                <td className="px-4 py-3">
                  <Button asChild size="sm" variant="outline" className="rounded-full">
                    <Link
                      href={`${KDS_BASE_PATH}/completed/${slugFromDisplayRef(row.displayRef)}`}
                    >
                      View →
                    </Link>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
