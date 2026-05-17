"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { KdsLiveClock } from "@/components/kds/kds-live-clock";
import {
  useCurrentOutletCode,
  useOpenOutletPicker,
} from "@/lib/kds/kds-outlet";
import { cn } from "@/lib/utils";

type KdsShellProps = {
  children: ReactNode;
};

const NAV_ITEMS = [
  { href: "/kds/incoming", label: "Incoming" },
  { href: "/kds/queue", label: "Queue" },
  { href: "/kds/active", label: "Active" },
  { href: "/kds/pre-orders", label: "Pre-Orders" },
  { href: "/kds/completed", label: "Completed" },
] as const;

export function KdsShell({ children }: KdsShellProps) {
  const pathname = usePathname() ?? "/kds";
  const outletCode = useCurrentOutletCode();
  const openOutletPicker = useOpenOutletPicker();
  const isOrderDetail = pathname.startsWith("/kds/order/");
  const isCompletedDetail = pathname.startsWith("/kds/completed/");
  const compactTabs = isOrderDetail || isCompletedDetail;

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
              {isCompletedDetail ? "Completed Orders · View Detail" : "Active"}
            </p>
          ) : (
            <nav className="hidden flex-wrap items-center justify-center gap-4 lg:flex xl:gap-8">
              {NAV_ITEMS.map((item) => (
                <KdsNavLink key={item.href} item={item} pathname={pathname} />
              ))}
            </nav>
          )}

          <div className="flex shrink-0 flex-col items-end gap-2 pt-1">
            <p className="text-xl font-bold tabular-nums tracking-tight">
              <KdsLiveClock />
            </p>
            <button
              className="text-xs font-semibold underline-offset-2 hover:underline"
              type="button"
              onClick={() => openOutletPicker()}
            >
              {outletCode ? `Outlet · ${outletCode}` : "Choose outlet"}
            </button>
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
}: {
  item: (typeof NAV_ITEMS)[number];
  pathname: string;
}) {
  const active = pathname === item.href;

  return (
    <Link
      className={cn(
        "relative pb-1 text-sm font-semibold transition-colors",
        active
          ? "text-primary after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:bg-primary"
          : "text-muted-foreground hover:text-foreground",
      )}
      href={item.href}
    >
      {item.label}
    </Link>
  );
}

function KdsMobileNavLink({
  item,
  pathname,
}: {
  item: (typeof NAV_ITEMS)[number];
  pathname: string;
}) {
  const active = pathname === item.href;

  return (
    <Link
      className={cn(
        "rounded-full px-3 py-1 text-xs font-semibold",
        active
          ? "bg-primary text-primary-foreground"
          : "border border-input bg-background",
      )}
      href={item.href}
    >
      {item.label}
    </Link>
  );
}
