"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bike, History, Home, User } from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { KdsLiveClock } from "@/components/kds/kds-live-clock";
import { StaffProfileMenu } from "@/components/kds/staff-profile-menu";
import { useKdsSession } from "@/lib/kds/kds-outlet";
import { cn } from "@/lib/utils";

type DeliveryShellProps = {
  children: ReactNode;
};

const NAV_ITEMS = [
  { href: "/delivery", label: "Home", icon: Home, match: "exact" as const },
  {
    href: "/delivery/active",
    label: "Active",
    icon: Bike,
    match: "prefix" as const,
  },
  {
    href: "/delivery/history",
    label: "History",
    icon: History,
    match: "prefix" as const,
  },
  {
    href: "/delivery/profile",
    label: "Profile",
    icon: User,
    match: "prefix" as const,
  },
] as const;

function isItemActive(
  pathname: string,
  item: { href: string; match: "exact" | "prefix" },
) {
  if (item.match === "exact") return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function isOrderRoute(pathname: string) {
  return pathname.startsWith("/delivery/orders/");
}

export function DeliveryShell({ children }: DeliveryShellProps) {
  const pathname = usePathname() ?? "/delivery";
  const session = useKdsSession();
  const hideNav = isOrderRoute(pathname);

  return (
    <div className="flex min-h-screen flex-col bg-surface-warm text-foreground">
      <header className="border-b border-border bg-card">
        <div className="flex items-start justify-between gap-4 px-4 py-4 md:px-8">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="mt-1 w-1 shrink-0 self-stretch rounded-full bg-primary md:mt-0 md:w-1.5 md:self-auto md:py-6" />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="text-base font-bold tracking-tight text-foreground md:text-lg">
                  Daddy&apos;s Delivery
                </p>
                <Badge className="rounded-full px-3 py-0.5 font-bold">
                  Delivery
                </Badge>
              </div>
              <p className="max-w-xl text-sm font-semibold leading-snug text-primary">
                Pickups, runs, and drop-offs
              </p>
            </div>
          </div>

          {!hideNav ? (
            <nav className="hidden flex-wrap items-center justify-center gap-4 lg:flex xl:gap-8">
              {NAV_ITEMS.map((item) => (
                <DeliveryTopNavLink
                  key={item.href}
                  item={item}
                  pathname={pathname}
                />
              ))}
            </nav>
          ) : null}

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
            <StaffProfileMenu />
          </div>
        </div>
      </header>

      <main className="flex-1 pb-24 lg:pb-8">{children}</main>

      {!hideNav ? (
        <nav
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card lg:hidden"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <ul className="mx-auto grid max-w-3xl grid-cols-4">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <DeliveryBottomNavLink item={item} pathname={pathname} />
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}

function DeliveryTopNavLink({
  item,
  pathname,
}: {
  item: (typeof NAV_ITEMS)[number];
  pathname: string;
}) {
  const active = isItemActive(pathname, item);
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

function DeliveryBottomNavLink({
  item,
  pathname,
}: {
  item: (typeof NAV_ITEMS)[number];
  pathname: string;
}) {
  const Icon = item.icon;
  const active = isItemActive(pathname, item);
  return (
    <Link
      href={item.href}
      className={cn(
        "flex flex-col items-center justify-center gap-1 py-2 text-[0.6875rem] font-semibold transition-colors",
        active ? "text-primary" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className={cn("size-5", active && "stroke-[2.5]")} />
      <span>{item.label}</span>
    </Link>
  );
}
