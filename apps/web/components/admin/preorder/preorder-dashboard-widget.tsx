"use client";

import { CalendarClock, RefreshCw } from "lucide-react";

import { marketDefaults, type Market } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminPreOrderDashboard } from "@/hooks/admin/preorder/use-preorder-slots";
import { capacityLabel, slotDateTimeLabel } from "@/lib/preorder";
import { formatMoney } from "@/lib/money";

type PreOrderDashboardWidgetProps = {
  market: Market;
};

/**
 * Admin-overview capacity widget: the next upcoming pre-order slots with their
 * live fill rate and the revenue already committed via advance deposits.
 */
export function PreOrderDashboardWidget({
  market,
}: PreOrderDashboardWidgetProps) {
  const dashboardQuery = useAdminPreOrderDashboard(market);
  const dashboard = dashboardQuery.data;
  const currency = marketDefaults[market].currency;
  const locale = marketDefaults[market].locale;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarClock className="size-4 text-primary" />
          <CardTitle className="text-base">Upcoming pre-orders</CardTitle>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => void dashboardQuery.refetch()}
          disabled={dashboardQuery.isFetching}
        >
          <RefreshCw className="size-3.5" /> Refresh
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {dashboardQuery.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : dashboardQuery.isError ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            Couldn&apos;t load the pre-order overview.
          </div>
        ) : !dashboard || dashboard.slots.length === 0 ? (
          <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No upcoming pre-order slots scheduled.
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <SummaryStat
                label="Advance deposit revenue"
                value={formatMoney(
                  dashboard.totalAdvanceRevenueMinor,
                  currency,
                  locale,
                )}
              />
              <SummaryStat
                label="Upcoming slots"
                value={dashboard.upcomingSlotCount.toString()}
              />
            </div>

            <ul className="space-y-3">
              {dashboard.slots.map((slot) => (
                <li
                  key={slot.id}
                  className="rounded-xl border border-border bg-card p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-foreground">
                        {slot.name}
                      </span>
                      <Badge variant="outline">{slot.code}</Badge>
                      {slot.kitchenName ? (
                        <span className="text-xs text-muted-foreground">
                          {slot.kitchenName}
                        </span>
                      ) : null}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {slotDateTimeLabel(slot)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-3">
                    <Progress
                      value={slot.fillPercent ?? 0}
                      className="h-2 flex-1"
                    />
                    <span className="w-16 text-right text-xs font-medium text-foreground">
                      {slot.fillPercent == null
                        ? "No cap"
                        : `${slot.fillPercent}%`}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-muted-foreground">
                    Advance:{" "}
                    {capacityLabel(
                      slot.advanceBooked,
                      slot.advanceCapacity,
                      slot.advanceCapacity == null
                        ? null
                        : slot.advanceCapacity - slot.advanceBooked,
                    )}{" "}
                    · Pay-later:{" "}
                    {capacityLabel(
                      slot.payLaterBooked,
                      slot.payLaterCapacity,
                      slot.payLaterCapacity == null
                        ? null
                        : slot.payLaterCapacity - slot.payLaterBooked,
                    )}
                    {slot.advanceRevenueMinor > 0
                      ? ` · ${formatMoney(slot.advanceRevenueMinor, currency, locale)} deposits`
                      : ""}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface-warm/40 p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-xl font-semibold text-foreground">{value}</p>
    </div>
  );
}
