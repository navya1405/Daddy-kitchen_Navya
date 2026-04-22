"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ChevronDown, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";

import { HeaderCartButton } from "./header-cart-button";

export function PublicTopBar() {
  const pathname = usePathname();
  if (
    pathname === "/search" ||
    pathname?.startsWith("/search/") ||
    pathname?.startsWith("/outlets/")
  ) {
    return null;
  }

  return (
    <header className="bg-background">
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-3 px-4 pb-3 pt-4 sm:px-6">
        <Link
          href="/search"
          className="group flex min-w-0 flex-1 items-start gap-2.5 text-left"
        >
          <MapPin
            className="mt-0.5 size-[1.125rem] shrink-0 text-primary"
            strokeWidth={2.25}
          />
          <div className="min-w-0">
            <p className="text-[0.6875rem] font-medium leading-none text-muted-foreground">
              Location
            </p>
            <p className="mt-1 flex items-center gap-0.5 text-[0.9375rem] font-bold leading-snug tracking-tight text-foreground">
              <span className="truncate">
                Vishakhapatnam, Andhra Pradesh, India
              </span>
              <ChevronDown className="size-4 shrink-0 text-foreground opacity-80" />
            </p>
          </div>
        </Link>
        <div className="flex shrink-0 items-center gap-2.5">
          <Button
            variant="outline"
            asChild
            className="h-10 rounded-xl border-border bg-card px-5 text-[0.8125rem] font-semibold text-primary shadow-none hover:bg-muted hover:text-primary"
          >
            <Link href="/login">Login</Link>
          </Button>
          <HeaderCartButton variant="dark" />
        </div>
      </div>
    </header>
  );
}
