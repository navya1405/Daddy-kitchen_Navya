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
    <header className="bg-white">
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-3 px-4 pb-3 pt-4 sm:px-6">
        <Link
          href="/search"
          className="group flex min-w-0 flex-1 items-start gap-2.5 text-left"
        >
          <MapPin
            className="mt-0.5 size-[1.125rem] shrink-0 text-[#FF7D29]"
            strokeWidth={2.25}
          />
          <div className="min-w-0">
            <p className="text-[0.6875rem] font-medium leading-none text-[#9a9a9a]">
              Location
            </p>
            <p className="mt-1 flex items-center gap-0.5 text-[0.9375rem] font-bold leading-snug tracking-tight text-[#1a1a1a]">
              <span className="truncate">
                Vishakhapatnam, Andhra Pradesh, India
              </span>
              <ChevronDown className="size-4 shrink-0 text-[#1a1a1a] opacity-80" />
            </p>
          </div>
        </Link>
        <div className="flex shrink-0 items-center gap-2.5">
          <Button
            variant="outline"
            asChild
            className="h-10 rounded-xl border-[#e8e8e8] bg-white px-5 text-[0.8125rem] font-semibold text-[#FF6B00] shadow-none hover:bg-[#fafafa] hover:text-[#FF6B00]"
          >
            <Link href="/login">Login</Link>
          </Button>
          <HeaderCartButton variant="dark" />
        </div>
      </div>
    </header>
  );
}
