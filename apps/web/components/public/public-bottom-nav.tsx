"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  ClipboardList,
  CreditCard,
  Home,
  UserRound,
} from "lucide-react";

import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home", Icon: Home, match: (p: string) => p === "/" },
  {
    href: "/orders",
    label: "Orders",
    Icon: ClipboardList,
    match: (p: string) => p.startsWith("/orders"),
  },
  {
    href: "/pay",
    label: "Pay",
    Icon: CreditCard,
    match: (p: string) => p.startsWith("/pay"),
  },
  {
    href: "/account",
    label: "Profile",
    Icon: UserRound,
    match: (p: string) => p.startsWith("/account"),
  },
] as const;

export function PublicBottomNav() {
  const pathname = usePathname() ?? "/";

  return (
    <nav
      aria-label="Primary"
      className="w-full rounded-2xl border border-neutral-200 bg-white py-2"
    >
      <div className="flex justify-around px-2 sm:px-4">
        {navItems.map(({ href, label, Icon, match }) => {
          const active = match(pathname);
          return (
            <Link
              key={label}
              href={href}
              className={cn(
                "flex min-w-[4.25rem] flex-col items-center gap-1 py-1.5 text-[0.6875rem] font-medium transition-colors",
                active ? "text-[#FF7D29]" : "text-[#a8a8a8]",
              )}
            >
              <Icon
                className="size-[1.35rem]"
                strokeWidth={active ? 2.25 : 1.85}
              />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
