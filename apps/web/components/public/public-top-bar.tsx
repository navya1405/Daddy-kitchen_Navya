"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { ChevronDown, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useOutletByCode } from "@/hooks/use-outlets";
import { getSelectedOutlet } from "@/lib/storage/selected-outlet";
import { useRuntime } from "@/providers/runtime-provider";
import { useOutletSelectorStore } from "@/stores/outlet-selector";

import { HeaderCartButton } from "./header-cart-button";

export function PublicTopBar() {
  const pathname = usePathname();
  const runtime = useRuntime();
  const openDialog = useOutletSelectorStore((s) => s.openDialog);
  const [persistedCode, setPersistedCode] = useState<string | null>(null);

  useEffect(() => {
    const stored = getSelectedOutlet(runtime.market);
    setPersistedCode(stored?.code ?? null);
    // Re-read on store-driven dialog close (in case user picked a new outlet).
    const unsub = useOutletSelectorStore.subscribe((state, prev) => {
      if (prev.open && !state.open) {
        const next = getSelectedOutlet(runtime.market);
        setPersistedCode(next?.code ?? null);
      }
    });
    return unsub;
  }, [runtime.market]);

  const outletQuery = useOutletByCode(persistedCode);
  const outlet = outletQuery.data;

  const hidePrefixes = ["/login", "/signup"];
  if (hidePrefixes.some((prefix) => pathname?.startsWith(prefix))) {
    return null;
  }

  const locationLine = outlet
    ? [outlet.name, outlet.city, outlet.address].filter(Boolean).join(", ")
    : persistedCode
      ? "Loading…"
      : "Tap to choose your outlet";

  return (
    <header className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-3 px-4 pb-1.5 pt-4 sm:px-6 sm:pb-2">
        <button
          type="button"
          onClick={() => openDialog()}
          className="group grid min-w-0 flex-1 grid-cols-[auto_1fr] gap-x-2.5 gap-y-1 text-left"
          aria-label="Change outlet"
        >
          <MapPin
            className="row-start-1 mt-0.5 size-[1.125rem] shrink-0 self-start text-primary"
            strokeWidth={2.25}
            aria-hidden
          />
          <div className="row-start-1 flex min-w-0 items-center gap-1 self-center">
            <span className="text-[0.6875rem] font-medium leading-none text-muted-foreground">
              {outlet ? "Outlet" : "Location"}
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
