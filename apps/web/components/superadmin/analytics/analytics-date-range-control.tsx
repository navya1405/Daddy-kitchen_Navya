"use client";

import type { SuperAdminAnalyticsRange } from "@repo/shared";

import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type AnalyticsRangeState = {
  range: SuperAdminAnalyticsRange;
  from: string;
  to: string;
};

type AnalyticsDateRangeControlProps = {
  value: AnalyticsRangeState;
  onChange: (next: AnalyticsRangeState) => void;
};

const RANGE_TABS: Array<{ label: string; value: SuperAdminAnalyticsRange }> = [
  { label: "7 Days", value: "7d" },
  { label: "30 Days", value: "30d" },
  { label: "3 Months", value: "3m" },
  { label: "Custom", value: "custom" },
];

export function AnalyticsDateRangeControl({
  value,
  onChange,
}: AnalyticsDateRangeControlProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Tabs
        value={value.range}
        onValueChange={(next) =>
          onChange({ ...value, range: next as SuperAdminAnalyticsRange })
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
export function analyticsQueryFromState(state: AnalyticsRangeState) {
  return {
    range: state.range,
    ...(state.range === "custom"
      ? { from: state.from, to: state.to }
      : {}),
  };
}

export function isAnalyticsRangeReady(state: AnalyticsRangeState): boolean {
  return state.range !== "custom" || Boolean(state.from && state.to);
}
