"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { ChevronDown, ChevronRight, Home, MapPin } from "lucide-react";
import type { PublicOutletMetadataDto } from "@repo/shared";

import { Button } from "@/components/ui/button";
import { isPublicAuthEntryPath } from "@/lib/public-nav";
import { getSelectedOutlet } from "@/lib/storage/selected-outlet";
import { useRuntime } from "@/providers/runtime-provider";
import { useOutletSelectorStore } from "@/stores/outlet-selector";

import { HeaderCartButton } from "./header-cart-button";

type PublicTopBarProps = {
  initialOutlets: PublicOutletMetadataDto[];
  initialSelectedOutlet: PublicOutletMetadataDto | null;
  user: {
    name: string;
    email: string;
  } | null;
};

function getDisplayName(user: PublicTopBarProps["user"]) {
  if (!user) return "";

  return user.name.trim().split(/\s+/)[0] || user.email;
}

export function PublicTopBar({
  initialOutlets,
  initialSelectedOutlet,
  user,
}: PublicTopBarProps) {
  const pathname = usePathname();
  const runtime = useRuntime();
  const openDialog = useOutletSelectorStore((s) => s.openDialog);
  const [persistedCode, setPersistedCode] = useState<string | null>(
    initialSelectedOutlet?.code ?? null,
  );

  useEffect(() => {
    const stored = getSelectedOutlet(runtime.market);
    setPersistedCode(
      stored?.selectedOutletCode ?? initialSelectedOutlet?.code ?? null,
    );
    const unsub = useOutletSelectorStore.subscribe((state, prev) => {
      if (prev.open && !state.open) {
        const next = getSelectedOutlet(runtime.market);
        setPersistedCode(next?.selectedOutletCode ?? null);
      }
    });
    return unsub;
  }, [initialSelectedOutlet, runtime.market]);

  const outlet = persistedCode
    ? (initialOutlets.find((entry) => entry.code === persistedCode) ?? null)
    : null;

  if (isPublicAuthEntryPath(pathname ?? "")) {
    return (
      <Link
        href="/"
        className="absolute left-4 top-4 z-50 inline-flex rounded-[var(--radius-control)] text-primary transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:left-6"
        aria-label="Home"
      >
        <Home className="size-6" strokeWidth={2.25} aria-hidden />
      </Link>
    );
  }

  const locationLine = outlet
    ? [outlet.name, outlet.city, outlet.address].filter(Boolean).join(", ")
    : "Tap to choose your outlet";
  const displayName = getDisplayName(user);

  return (
    <header className="border-b border-border/70 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-3 px-4 pb-1.5 pt-4 sm:px-6 sm:pb-2">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <button
            type="button"
            onClick={() => openDialog()}
            className="group grid min-w-0 flex-1 grid-cols-[auto_1fr] gap-x-2.5 gap-y-1 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            aria-label="Choose outlet — where we deliver from"
          >
            <MapPin
              className="row-start-1 mt-0.5 size-[1.125rem] shrink-0 self-start text-primary"
              strokeWidth={2.25}
              aria-hidden
            />
            <div className="row-start-1 flex min-w-0 items-center gap-1 self-center">
              <span className="text-[0.6875rem] font-medium leading-none text-muted-foreground">
                Delivery from
              </span>
              <ChevronDown
                className="size-4 shrink-0 text-foreground opacity-80"
                strokeWidth={2.25}
                aria-hidden
              />
            </div>
            <p className="col-span-2 min-w-0 text-[0.9375rem] font-bold leading-snug tracking-tight text-foreground">
              <span className="block truncate">{locationLine}</span>
            </p>
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          {user ? (
            <Button
              variant="ghost"
              asChild
              className="group h-11 rounded-full border border-primary/30 bg-primary/5 px-2 pr-3 text-primary shadow-none transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
            >
              <Link
                href="/account"
                title="Go to your account"
                aria-label={`Go to your account, signed in as ${displayName}`}
                className="flex items-center gap-2.5"
              >
                <span
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-[0.8125rem] font-bold uppercase text-primary-foreground"
                  aria-hidden
                >
                  {displayName.charAt(0)}
                </span>
                <span className="flex min-w-0 flex-col items-start leading-none">
                  <span className="text-[0.625rem] font-semibold uppercase tracking-wide text-primary/70">
                    My account
                  </span>
                  <span className="max-w-[7rem] truncate text-[0.8125rem] font-bold">
                    Hi, {displayName}
                  </span>
                </span>
                <ChevronRight
                  className="size-4 shrink-0 text-primary/70 transition-transform group-hover:translate-x-0.5"
                  strokeWidth={2.5}
                  aria-hidden
                />
              </Link>
            </Button>
          ) : (
            <Button
              variant="outline"
              asChild
              className="h-10 rounded-xl border-border bg-card px-5 text-[0.8125rem] font-semibold text-primary shadow-none hover:bg-muted hover:text-primary"
            >
              <Link href="/login">Login</Link>
            </Button>
          )}
          <HeaderCartButton variant="dark" />
        </div>
      </div>
    </header>
  );
}
