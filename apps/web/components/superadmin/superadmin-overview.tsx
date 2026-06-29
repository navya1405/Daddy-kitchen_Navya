"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import type {
  Market,
  SuperAdminAlertDto,
  SuperAdminAlertSeverity,
  SuperAdminRevenueTrendDto,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useSuperAdminDashboardAlerts,
  useSuperAdminDashboardKpis,
  useSuperAdminDashboardRevenueTrend,
  useSuperAdminDashboardTopLocations,
} from "@/hooks/superadmin/dashboard/use-dashboard";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type Props = { market: Market };

const COUNTRY_LABEL: Record<Market, string> = {
  UK: "United Kingdom",
  IN: "India",
};

function useMoneyFormatter(market: Market) {
  const { locale } = marketDefaults[market];
  return (amountMinor: number, currencyCode: string) =>
    formatMoney(amountMinor, currencyCode, locale);
}

function formatTimestamp(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function SuperadminOverview({ market }: Props) {
  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-xl font-bold text-foreground sm:text-2xl">
          Platform Overview
        </h2>
        <p className="mt-1 text-[0.8125rem] text-muted-foreground">
          All restaurants · {COUNTRY_LABEL[market]} · Live data
        </p>
      </section>

      <KpiCards market={market} />
      <TopLocations market={market} />
      <AlertsFeed market={market} />
      <RevenueTrend market={market} />
    </div>
  );
}

function StatCard({
  label,
  hint,
  accent,
  children,
}: {
  label: string;
  hint?: string;
  accent?: "primary" | "success";
  children: React.ReactNode;
}) {
  const accentClass =
    accent === "primary"
      ? "before:bg-primary"
      : accent === "success"
        ? "before:bg-success"
        : "";

  return (
    <div
      className={cn(
        "rounded-lg bg-card p-4 shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] sm:p-5",
        accent &&
          `relative overflow-hidden before:absolute before:left-0 before:top-0 before:h-full before:w-1 ${accentClass}`,
      )}
    >
      <p className="text-[0.6875rem] font-medium text-muted-foreground">{label}</p>
      <div className="mt-2">{children}</div>
      {hint ? (
        <p className="mt-3 text-[0.6875rem] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

function KpiCards({ market }: { market: Market }) {
  const formatMarketMoney = useMoneyFormatter(market);
  const { data, isLoading, isError, error } =
    useSuperAdminDashboardKpis(market);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-[116px] rounded-lg" />
        ))}
      </div>
    );
  }

  if (isError || !data) {
    return (
      <PageStatusPanel
        title="Couldn't load KPIs"
        description={error?.message ?? "Please try again in a moment."}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <StatCard label="Total Revenue" hint="This month">
        <p className="text-2xl font-bold leading-none text-foreground sm:text-[1.625rem]">
          {formatMarketMoney(data.revenueMinor, data.currencyCode)}
        </p>
      </StatCard>

      <StatCard label="Total Orders" hint="This month, all outlets">
        <p className="text-2xl font-bold leading-none text-foreground sm:text-[1.625rem]">
          {data.totalOrders.toLocaleString()}
        </p>
      </StatCard>

      <StatCard label="Active Restaurants" accent="primary" hint="Live now">
        <p className="text-2xl font-bold leading-none text-primary sm:text-[1.625rem]">
          {data.activeRestaurants}
        </p>
      </StatCard>

      <StatCard label="Active Users" hint="Customers active (30 days)">
        <p className="text-2xl font-bold leading-none text-foreground sm:text-[1.625rem]">
          {data.activeUsers.toLocaleString()}
        </p>
      </StatCard>

      <StatCard
        label="Avg Rating"
        accent="success"
        hint={`${data.reviewCount.toLocaleString()} reviews`}
      >
        <p className="text-2xl font-bold leading-none text-success sm:text-[1.625rem]">
          {data.averageRating == null
            ? "—"
            : `${data.averageRating.toFixed(1)} / 5`}
        </p>
      </StatCard>
    </div>
  );
}

function StatusBadge({ status }: { status: "live" | "offline" }) {
  if (status === "live") {
    return (
      <span className="inline-flex rounded-md border border-success bg-success/10 px-2.5 py-0.5 text-[0.625rem] font-semibold text-success">
        Live
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-md border border-border bg-muted px-2.5 py-0.5 text-[0.625rem] font-semibold text-muted-foreground">
      Offline
    </span>
  );
}

function TopLocations({ market }: { market: Market }) {
  const formatMarketMoney = useMoneyFormatter(market);
  const { data, isLoading, isError, error } =
    useSuperAdminDashboardTopLocations(market);

  return (
    <section className="overflow-hidden rounded-lg bg-card shadow-[0_2px_8px_0_rgba(31,31,31,0.06)]">
      <div className="px-4 py-4 sm:px-6">
        <h3 className="text-[0.9375rem] font-semibold text-foreground">
          Restaurant Performance
        </h3>
      </div>

      {isLoading ? (
        <div className="space-y-px px-4 pb-4 sm:px-6">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      ) : isError || !data ? (
        <div className="px-4 pb-6 sm:px-6">
          <PageStatusPanel
            title="Couldn't load restaurants"
            description={error?.message ?? "Please try again in a moment."}
          />
        </div>
      ) : data.locations.length === 0 ? (
        <p className="px-6 pb-6 text-[0.8125rem] text-muted-foreground">
          No active restaurants yet.
        </p>
      ) : (
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-surface-warm">
              <tr className="text-left text-[0.625rem] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-2.5">Restaurant</th>
                <th className="px-6 py-2.5">Location</th>
                <th className="px-6 py-2.5">Orders</th>
                <th className="px-6 py-2.5">Revenue</th>
                <th className="px-6 py-2.5">Rating</th>
                <th className="px-6 py-2.5">Status</th>
                <th className="px-6 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {data.locations.map((location, index) => (
                <tr
                  key={location.outletId}
                  className={index % 2 === 0 ? "bg-surface-cool" : "bg-card"}
                >
                  <td className="px-6 py-4">
                    <p className="text-[0.8125rem] font-bold text-foreground">
                      {location.name}
                    </p>
                  </td>
                  <td className="px-6 py-4 text-[0.8125rem] text-muted-foreground">
                    {location.location ?? "—"}
                  </td>
                  <td className="px-6 py-4 text-[0.8125rem] font-semibold text-foreground">
                    {location.orders.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-[0.8125rem] font-semibold text-foreground">
                    {formatMarketMoney(
                      location.revenueMinor,
                      location.currencyCode,
                    )}
                  </td>
                  <td className="px-6 py-4 text-[0.8125rem] font-bold text-warning">
                    {location.rating == null
                      ? "—"
                      : location.rating.toFixed(1)}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={location.status} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      href={`/superadmin/stores/${location.outletId}`}
                      className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-primary hover:underline"
                    >
                      View
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Mobile cards */}
      {data && data.locations.length > 0 ? (
        <div className="grid gap-px bg-border/70 md:hidden">
          {data.locations.map((location, index) => (
            <article
              key={location.outletId}
              className={index % 2 === 0 ? "bg-surface-cool p-4" : "bg-card p-4"}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-foreground">
                    {location.name}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {location.location ?? "—"}
                  </p>
                </div>
                <StatusBadge status={location.status} />
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-3">
                <div>
                  <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Orders
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-foreground">
                    {location.orders.toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Revenue
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-foreground">
                    {formatMarketMoney(
                      location.revenueMinor,
                      location.currencyCode,
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Rating
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-warning">
                    {location.rating == null
                      ? "—"
                      : location.rating.toFixed(1)}
                  </dd>
                </div>
              </dl>
              <Link
                href={`/superadmin/stores/${location.outletId}`}
                className="mt-4 inline-flex items-center gap-1 text-[0.75rem] font-semibold text-primary hover:underline"
              >
                View store analysis
                <ArrowRight className="size-3.5" />
              </Link>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}

const SEVERITY_STYLES: Record<
  SuperAdminAlertSeverity,
  { dot: string; border: string }
> = {
  red: { dot: "bg-destructive", border: "border-l-destructive" },
  amber: { dot: "bg-warning", border: "border-l-warning" },
  blue: { dot: "bg-primary", border: "border-l-primary" },
  green: { dot: "bg-success", border: "border-l-success" },
};

function AlertRow({ alert }: { alert: SuperAdminAlertDto }) {
  const styles = SEVERITY_STYLES[alert.severity];
  return (
    <article
      className={cn(
        "flex items-start gap-3 border-l-4 bg-surface-cool px-4 py-3",
        styles.border,
      )}
    >
      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", styles.dot)} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[0.8125rem] font-semibold text-foreground">
            {alert.title}
          </p>
          <time className="shrink-0 text-[0.6875rem] text-muted-foreground">
            {formatTimestamp(alert.timestamp)}
          </time>
        </div>
        <p className="mt-0.5 line-clamp-2 text-[0.75rem] text-muted-foreground">
          {alert.description}
        </p>
      </div>
    </article>
  );
}

function AlertsFeed({ market }: { market: Market }) {
  const { data, isLoading, isError, error } =
    useSuperAdminDashboardAlerts(market);

  return (
    <section className="overflow-hidden rounded-lg bg-card shadow-[0_2px_8px_0_rgba(31,31,31,0.06)]">
      <div className="px-4 py-4 sm:px-6">
        <h3 className="text-[0.9375rem] font-semibold text-foreground">
          Alerts &amp; Actions
        </h3>
      </div>

      {isLoading ? (
        <div className="space-y-px px-4 pb-4 sm:px-6">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-16 w-full" />
          ))}
        </div>
      ) : isError || !data ? (
        <div className="px-4 pb-6 sm:px-6">
          <PageStatusPanel
            title="Couldn't load alerts"
            description={error?.message ?? "Please try again in a moment."}
          />
        </div>
      ) : data.alerts.length === 0 ? (
        <p className="px-6 pb-6 text-[0.8125rem] text-muted-foreground">
          No active alerts. Complaint and capacity alerts will appear here as
          they arise.
        </p>
      ) : (
        <div className="grid gap-px bg-border/70">
          {data.alerts.map((alert) => (
            <AlertRow key={alert.id} alert={alert} />
          ))}
        </div>
      )}

      {data && data.unavailableTypes.length > 0 ? (
        <p className="border-t border-border/60 px-6 py-3 text-[0.6875rem] text-muted-foreground">
          Coming in a later phase: {data.unavailableTypes.join(", ")}.
        </p>
      ) : null}
    </section>
  );
}

function RevenueTrend({ market }: { market: Market }) {
  const formatMarketMoney = useMoneyFormatter(market);
  const { data, isLoading, isError, error } =
    useSuperAdminDashboardRevenueTrend(market);

  if (isLoading) {
    return <Skeleton className="h-80 w-full rounded-lg" />;
  }

  if (isError || !data) {
    return (
      <PageStatusPanel
        title="Couldn't load revenue trend"
        description={error?.message ?? "Please try again in a moment."}
      />
    );
  }

  return <TrendChart data={data} formatMarketMoney={formatMarketMoney} />;
}

function TrendChart({
  data,
  formatMarketMoney,
}: {
  data: SuperAdminRevenueTrendDto;
  formatMarketMoney: (amountMinor: number, currencyCode: string) => string;
}) {
  const max = Math.max(...data.points.map((point) => point.amountMinor), 1);

  return (
    <section className="rounded-lg bg-card p-4 shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] sm:p-5">
      <h3 className="text-sm font-semibold text-foreground">
        Revenue Trend — Last 6 Months
      </h3>
      <div className="mt-6 grid h-64 grid-cols-3 items-end gap-3 sm:grid-cols-6 sm:gap-4">
        {data.points.map((point) => (
          <div
            key={point.month}
            className="flex h-full flex-col items-center justify-end"
          >
            <span className="mb-1 text-[0.625rem] font-semibold text-foreground sm:text-[0.6875rem]">
              {formatMarketMoney(point.amountMinor, data.currencyCode)}
            </span>
            <div
              className={cn(
                "w-full max-w-10 rounded sm:max-w-none",
                point.isCurrent ? "bg-primary" : "bg-surface-warm",
              )}
              style={{
                height: `${Math.max((point.amountMinor / max) * 100, 2)}%`,
              }}
            />
            <span className="mt-2 text-[0.625rem] text-muted-foreground sm:text-[0.6875rem]">
              {point.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
