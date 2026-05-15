"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { PUBLIC_PRIMARY_NAV } from "@/lib/public-nav";

export function PublicBottomNav() {
  const pathname = usePathname() ?? "/";

  return (
    <nav
      aria-label="Primary"
      className="w-full rounded-2xl border border-border bg-card py-2"
    >
      <div className="flex justify-between gap-1 px-1 sm:justify-around sm:px-4">
        {PUBLIC_PRIMARY_NAV.map(({ href, label, Icon, match }) => {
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
              <span className="max-w-[4.75rem] truncate text-center">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
