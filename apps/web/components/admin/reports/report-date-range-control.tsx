"use client";

import type { AdminReportRange } from "@repo/shared";

import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type ReportRangeState = {
  range: AdminReportRange;
  from: string;
  to: string;
};

type ReportDateRangeControlProps = {
  value: ReportRangeState;
  onChange: (next: ReportRangeState) => void;
};

const RANGE_TABS: Array<{ label: string; value: AdminReportRange }> = [
  { label: "Today", value: "today" },
  { label: "This Week", value: "week" },
  { label: "This Month", value: "month" },
  { label: "Custom", value: "custom" },
];

export function ReportDateRangeControl({
  value,
  onChange,
}: ReportDateRangeControlProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Tabs
        value={value.range}
        onValueChange={(next) =>
          onChange({ ...value, range: next as AdminReportRange })
        }
      >
        <TabsList>
          {RANGE_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {value.range === "custom" ? (
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={value.from}
            max={value.to || undefined}
            onChange={(event) =>
              onChange({ ...value, from: event.target.value })
            }
            className="w-auto"
            aria-label="From date"
          />
          <span className="text-sm text-muted-foreground">to</span>
          <Input
            type="date"
            value={value.to}
            min={value.from || undefined}
            onChange={(event) => onChange({ ...value, to: event.target.value })}
            className="w-auto"
            aria-label="To date"
          />
        </div>
      ) : null}
    </div>
  );
}
