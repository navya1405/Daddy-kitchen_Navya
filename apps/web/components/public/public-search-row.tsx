"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useState, useTransition, type FormEvent } from "react";

import { Check, ChevronDown, Search } from "lucide-react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const QUICK_OPTIONS = [
  { label: "PRE ORDER", quick: "pre-order" as const },
  { label: "DELIVERY", quick: "delivery" as const },
  { label: "DINE IN", quick: "dine-in" as const },
] as const;

type QuickMode = (typeof QUICK_OPTIONS)[number]["quick"];

function buildExploreUrl(quick: QuickMode) {
  return `/search/explore?${new URLSearchParams({ quick }).toString()}`;
}

export function PublicSearchRow() {
  const pathname = usePathname();
  const router = useRouter();
  const [quickMode, setQuickMode] = useState<QuickMode>("delivery");
  const [isPending, startTransition] = useTransition();

  const goExplore = useCallback(() => {
    const url = buildExploreUrl(quickMode);
    const navigate = () => {
      startTransition(() => {
        router.push(url);
      });
    };
    if (
      typeof document !== "undefined" &&
      "startViewTransition" in document &&
      typeof (document as Document & { startViewTransition?: (cb: () => void) => void })
        .startViewTransition === "function"
    ) {
      (document as Document & { startViewTransition: (cb: () => void) => void })
        .startViewTransition(() => {
          navigate();
        });
    } else {
      window.setTimeout(navigate, 160);
    }
  }, [quickMode, router, startTransition]);

  /** Explore + outlet pages ship their own search chrome — hide this row (must run after all hooks). */
  const hideOnExplore =
    pathname === "/search/explore" || pathname?.startsWith("/search/explore/");
  const hideOnOutlet = pathname?.startsWith("/outlets/");
  if (hideOnExplore || hideOnOutlet) {
    return null;
  }

  const selected =
    QUICK_OPTIONS.find((o) => o.quick === quickMode) ?? QUICK_OPTIONS[1];

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    goExplore();
  }

  return (
    <div className="bg-background px-4 pb-4 pt-0.5 sm:px-6">
      <form
        onSubmit={onSubmit}
        className="mx-auto flex max-w-6xl items-stretch gap-2.5"
      >
        <button
          type="submit"
          disabled={isPending}
          style={{ viewTransitionName: "primetime-search-bar" }}
          className={cn(
            "relative flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-full border border-orange-100 bg-surface-warm px-4 text-left transition-[transform,box-shadow,opacity,border-color] duration-200",
            "h-12 shadow-none hover:border-orange-200 hover:bg-card hover:shadow-[0_10px_36px_-16px_rgba(234,88,12,0.35)]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
            isPending &&
              "pointer-events-none scale-[0.985] opacity-80 motion-reduce:scale-100 motion-reduce:opacity-100",
          )}
        >
          <Search
            className="size-[1.125rem] shrink-0 text-primary"
            strokeWidth={2.25}
            aria-hidden
          />
          <span className="truncate text-[0.9375rem] font-medium text-muted-foreground">
            Search dishes, restaurants, cuisines…
          </span>
          <span className="pointer-events-none ml-auto hidden shrink-0 items-center gap-1 rounded-full bg-primary/12 px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wide text-orange-700 sm:inline-flex">
            Ultra
          </span>
        </button>

        <DropdownMenuPrimitive.Root modal={false}>
          <DropdownMenuPrimitive.Trigger asChild>
            <Button
              type="button"
              variant="default"
              className="flex h-12 min-w-[6.5rem] shrink-0 items-center justify-center gap-1 rounded-xl border border-primary bg-primary px-3 text-primary-foreground transition hover:bg-primary/90"
            >
              <span className="max-w-[5.5rem] truncate text-[0.6875rem] font-bold uppercase tracking-wide">
                {selected.label}
              </span>
              <ChevronDown className="size-3.5 shrink-0 opacity-95" strokeWidth={2.5} />
            </Button>
          </DropdownMenuPrimitive.Trigger>

          <DropdownMenuPrimitive.Portal>
            <DropdownMenuPrimitive.Content
              side="bottom"
              align="end"
              sideOffset={6}
              className={cn(
                "z-[100] min-w-[10.5rem] overflow-hidden rounded-xl border border-orange-100 bg-card p-1",
                "data-[side=bottom]:animate-in data-[side=bottom]:fade-in-0 data-[side=bottom]:zoom-in-95",
                "data-[side=top]:animate-in data-[side=top]:fade-in-0 data-[side=top]:zoom-in-95",
                "origin-(--radix-dropdown-menu-content-transform-origin)",
              )}
            >
              {QUICK_OPTIONS.map((opt) => {
                const isActive = quickMode === opt.quick;
                return (
                  <DropdownMenuPrimitive.Item
                    key={opt.quick}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-[0.75rem] font-bold uppercase tracking-wide outline-none",
                      isActive
                        ? "bg-surface-warm text-orange-700"
                        : "text-orange-800 focus:bg-surface-warm focus:text-orange-700 data-highlighted:bg-surface-warm data-highlighted:text-orange-700",
                    )}
                    onSelect={() => {
                      setQuickMode(opt.quick);
                      router.push(buildExploreUrl(opt.quick));
                    }}
                  >
                    <span>{opt.label}</span>
                    <span className="flex w-5 shrink-0 justify-end">
                      {isActive ? (
                        <Check
                          className="size-3.5 text-primary"
                          strokeWidth={2.5}
                          aria-hidden
                        />
                      ) : null}
                    </span>
                  </DropdownMenuPrimitive.Item>
                );
              })}
            </DropdownMenuPrimitive.Content>
          </DropdownMenuPrimitive.Portal>
        </DropdownMenuPrimitive.Root>
      </form>
    </div>
  );
}
