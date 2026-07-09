"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { CircleDot } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { KdsLiveClock } from "@/components/kds/kds-live-clock";
import { RefreshButton } from "@/components/shared/refresh-button";
import { StaffProfileMenu } from "@/components/kds/staff-profile-menu";
import { useKdsTabCounts } from "@/hooks/kds/use-kds-tab-counts";
import { useKdsSession } from "@/lib/kds/kds-outlet";
import { cn } from "@/lib/utils";

type KdsShellProps = {
  children: ReactNode;
};

const NAV_ITEMS = [
  { href: "/kds/incoming", label: "Incoming", view: "incoming" },
  { href: "/kds/queue", label: "Queue", view: "queue" },
  { href: "/kds/active", label: "Active", view: "active" },
  { href: "/kds/pre-orders", label: "Pre-Orders", view: "preorders" },
  { href: "/kds/ready", label: "Ready", view: "ready" },
] as const;

export function KdsShell({ children }: KdsShellProps) {
  const pathname = usePathname() ?? "/kds";
  const session = useKdsSession();
  const counts = useKdsTabCounts();
  const isOrderDetail = pathname.startsWith("/kds/order/");
  const isReadyDetail = pathname.startsWith("/kds/ready/");
  const compactTabs = isOrderDetail || isReadyDetail;

  return (
    <div className="min-h-screen bg-surface-warm text-foreground">
      <header className="border-b border-border bg-card">
        <div className="flex items-start justify-between gap-4 px-4 py-4 md:px-8">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="mt-1 w-1 shrink-0 self-stretch rounded-full bg-primary md:mt-0 md:w-1.5 md:self-auto md:py-6" />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="text-base font-bold tracking-tight text-foreground md:text-lg">
                  Daddy&apos;s Kitchen
                </p>
                <Badge className="rounded-full px-3 py-0.5 font-bold">
                  Kitchen Display
                </Badge>
              </div>
              <p className="max-w-xl text-sm font-semibold leading-snug text-primary">
                Kitchen
              </p>
            </div>
          </div>

          {compactTabs ? (
            <p className="hidden max-w-md text-center text-xs font-semibold tracking-normal text-muted-foreground md:block md:pt-1">
              {isReadyDetail ? "Ready Handoff - View Detail" : "Active"}
            </p>
          ) : (
            <nav className="hidden flex-wrap items-center justify-center gap-4 lg:flex xl:gap-8">
              {NAV_ITEMS.map((item) => (
                <KdsNavLink
                  key={item.href}
                  item={item}
                  pathname={pathname}
                  count={counts[item.view]}
                />
              ))}
            </nav>
          )}

          <div className="flex shrink-0 items-start gap-3 pt-1">
            <div className="flex flex-col items-end gap-1">
              <p className="text-xl font-bold tabular-nums tracking-tight">
                <KdsLiveClock />
              </p>
              <p className="text-xs font-semibold text-muted-foreground">
                {session?.outlet
                  ? `Outlet · ${session.outlet.code}`
                  : "No outlet assigned"}
              </p>
            </div>
            <RefreshButton queryKey={["kds"]} label="Refresh orders" />
            <StaffProfileMenu />
          </div>
        </div>

        {!compactTabs ? (
          <>
            <nav className="flex flex-wrap gap-3 border-t border-border px-4 py-2 lg:hidden">
              {NAV_ITEMS.map((item) => (
                <KdsMobileNavLink
                  key={item.href}
                  item={item}
                  pathname={pathname}
                  count={counts[item.view]}
                />
              ))}
            </nav>
            <div className="border-t border-border" />
          </>
        ) : null}
      </header>

      {children}
    </div>
  );
}

function KdsNavLink({
  item,
  pathname,
  count,
}: {
  item: (typeof NAV_ITEMS)[number];
  pathname: string;
  count: number | null;
}) {
  const active = pathname === item.href;

  return (
    <Link
      className={cn(
        "relative inline-flex items-center gap-1.5 pb-1 text-sm font-semibold transition-colors",
        active
          ? "text-primary after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:bg-primary"
          : "text-muted-foreground hover:text-foreground",
      )}
      href={item.href}
    >
      <span>{item.label}</span>
      <KdsCountBadge count={count} active={active} />
    </Link>
  );
}

function KdsMobileNavLink({
  item,
  pathname,
  count,
}: {
  item: (typeof NAV_ITEMS)[number];
  pathname: string;
  count: number | null;
}) {
  const active = pathname === item.href;

  return (
    <Link
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
        active
          ? "bg-primary text-primary-foreground"
          : "border border-input bg-background",
      )}
      href={item.href}
    >
      <span>{item.label}</span>
      <KdsCountBadge count={count} active={active} compact />
    </Link>
  );
}

function KdsCountBadge({
  count,
  active,
  compact = false,
}: {
  count: number | null;
  active: boolean;
  compact?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[0.625rem] font-extrabold tabular-nums leading-none",
        compact ? "min-w-7" : "min-w-8",
        active
          ? "bg-primary-foreground/20 text-current"
          : "bg-muted text-muted-foreground",
      )}
      aria-label={`${count ?? 0} orders`}
    >
      <CircleDot className="size-2.5" aria-hidden />
      {count ?? "-"}
    </span>
  );
}
