"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bike, ChefHat, ShieldCheck, Store } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  PUBLIC_PRIMARY_NAV,
  type PublicPrimaryNavItem,
} from "@/lib/public-nav";

export type PublicRoleNavTarget =
  | "superadmin"
  | "admin"
  | "kds"
  | "counter"
  | "delivery";

type PublicBottomNavProps = {
  roleNavTargets: PublicRoleNavTarget[];
};

function getRoleNavItem(target: PublicRoleNavTarget): PublicPrimaryNavItem {
  switch (target) {
    case "superadmin":
      return {
        href: "/superadmin",
        label: "Super",
        Icon: ShieldCheck,
        match: (p) => p.startsWith("/superadmin"),
      };
    case "admin":
      return {
        href: "/admin",
        label: "Admin",
        Icon: Store,
        match: (p) => p.startsWith("/admin"),
      };
    case "counter":
      return {
        href: "/counter",
        label: "Counter",
        Icon: ChefHat,
        match: (p) => p.startsWith("/counter"),
      };
    case "kds":
      return {
        href: "/kds",
        label: "KDS",
        Icon: ChefHat,
        match: (p) => p.startsWith("/kds"),
      };
    case "delivery":
      return {
        href: "/delivery",
        label: "Delivery",
        Icon: Bike,
        match: (p) => p.startsWith("/delivery"),
      };
  }
}

export function PublicBottomNav({ roleNavTargets }: PublicBottomNavProps) {
  const pathname = usePathname() ?? "/";
  const roleNavItems = roleNavTargets.map(getRoleNavItem);
  const navItems = roleNavItems.length
    ? [
        ...PUBLIC_PRIMARY_NAV.slice(0, 1),
        ...roleNavItems,
        ...PUBLIC_PRIMARY_NAV.slice(1),
      ]
    : PUBLIC_PRIMARY_NAV;

  return (
    <nav
      aria-label="Primary"
      className="w-full rounded-2xl border border-border bg-card py-2"
    >
      <div className="flex justify-between gap-1 px-1 sm:justify-around sm:px-4">
        {navItems.map(({ href, label, Icon, match }) => {
          const active = match(pathname);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[0.625rem] font-semibold transition-colors sm:gap-1 sm:text-[0.6875rem]",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon
                className="size-[1.3rem] sm:size-[1.35rem]"
                strokeWidth={active ? 2.25 : 1.85}
                aria-hidden
              />
              <span className="max-w-[4.75rem] truncate text-center">
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
