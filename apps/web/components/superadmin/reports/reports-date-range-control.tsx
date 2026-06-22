"use client";

import type { SuperAdminSalesReportRange } from "@repo/shared";

import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type ReportRangeState = {
  range: SuperAdminSalesReportRange;
  from: string;
  to: string;
};

type ReportsDateRangeControlProps = {
  value: ReportRangeState;
  onChange: (next: ReportRangeState) => void;
};

// FR-180: This Week / This Month / 3 Months / Custom. No Market filter —
// single-market deployment.
const RANGE_TABS: Array<{ label: string; value: SuperAdminSalesReportRange }> = [
  { label: "This Week", value: "week" },
  { label: "This Month", value: "month" },
  { label: "3 Months", value: "3m" },
  { label: "Custom", value: "custom" },
];

export function ReportsDateRangeControl({
  value,
  onChange,
}: ReportsDateRangeControlProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Tabs
        value={value.range}
        onValueChange={(next) =>
          onChange({ ...value, range: next as SuperAdminSalesReportRange })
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

// Build the API query from the control's local state. A custom range only
// becomes "ready" once both bounds are filled in.
export function reportQueryFromState(state: ReportRangeState) {
  return {
    range: state.range,
    ...(state.range === "custom" ? { from: state.from, to: state.to } : {}),
  };
}

export function isReportRangeReady(state: ReportRangeState): boolean {
  return state.range !== "custom" || Boolean(state.from && state.to);
}
