"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, Package, User } from "lucide-react";
import type { ReactNode } from "react";

import { KdsLiveClock } from "@/components/kds/kds-live-clock";
import { RefreshButton } from "@/components/shared/refresh-button";
import { StaffProfileMenu } from "@/components/kds/staff-profile-menu";
import { useKdsSession } from "@/lib/kds/kds-outlet";
import { cn } from "@/lib/utils";

type DeliveryShellProps = {
  children: ReactNode;
};

const NAV_ITEMS = [
  { href: "/delivery", label: "Orders", icon: Package, match: "exact" as const },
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
      <header className="sticky top-0 z-40 border-b border-border bg-card">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="h-8 w-1 shrink-0 rounded-full bg-primary" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-foreground">
                Daddy&apos;s Delivery
              </p>
              <p className="truncate text-xs font-medium text-muted-foreground">
                {session?.outlet
                  ? session.outlet.name || `Outlet ${session.outlet.code}`
                  : "No outlet assigned"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <p className="text-sm font-semibold tabular-nums text-muted-foreground">
              <KdsLiveClock />
            </p>
            <RefreshButton queryKey={["delivery"]} label="Refresh orders" />
            <StaffProfileMenu />
          </div>
        </div>
      </header>

      <main className="flex-1 pb-24 lg:pb-24">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </main>

      {!hideNav ? (
        <nav
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <ul className="mx-auto grid max-w-md grid-cols-3">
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
