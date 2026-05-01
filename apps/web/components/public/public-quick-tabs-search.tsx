"use client";

import { Bebas_Neue, Outfit } from "next/font/google";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition, type FormEvent } from "react";

import { Search } from "lucide-react";

import { cn } from "@/lib/utils";
import { HOME_FULFILLMENT } from "@/lib/home-fulfillment-content";
import {
  parsePublicQuickMode,
  PUBLIC_QUICK_TAB_OPTIONS,
  type PublicQuickMode,
} from "@/lib/public-quick-mode";

function buildExploreUrl(quick: PublicQuickMode) {
  return `/search/explore?${new URLSearchParams({ quick }).toString()}`;
}

/** Condensed display face for fulfillment tabs (distinct from body UI). */
const fulfillmentTabFont = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  adjustFontFallback: true,
});

/** Search field only — separate from tab display (Bebas). */
const searchFieldFont = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  adjustFontFallback: true,
});

/** Tabs + search used on the public shell and inside the home discover card. */
export function PublicQuickTabsSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const quickMode = parsePublicQuickMode(searchParams.get("quick"));
  const chrome = HOME_FULFILLMENT[quickMode];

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
      (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(
        () => {
          navigate();
        },
      );
    } else {
      window.setTimeout(navigate, 160);
    }
  }, [quickMode, router, startTransition]);

  function setQuick(quick: PublicQuickMode) {
    const next = new URLSearchParams(searchParams.toString());
    const isHome = pathname === "/" || pathname === "";
    if (isHome && quick === "delivery") {
      next.delete("quick");
    } else {
      next.set("quick", quick);
    }
    const qs = next.toString();
    const target = isHome ? (qs ? `/?${qs}` : "/") : qs ? `${pathname}?${qs}` : pathname;
    startTransition(() => {
      router.replace(target, { scroll: false });
    });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    goExplore();
  }

  return (
    <div className="w-full bg-background pt-2 sm:pt-2.5">
      <div
        className={cn(
          "flex w-full items-end gap-1 sm:gap-1.5",
          fulfillmentTabFont.className,
        )}
        role="tablist"
        aria-label="How you want to order"
      >
        {PUBLIC_QUICK_TAB_OPTIONS.map((opt) => {
          const active = quickMode === opt.quick;
          return (
            <button
              key={opt.quick}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={opt.label}
              onClick={() => setQuick(opt.quick)}
              disabled={isPending}
              className={cn(
                "flex min-h-[5rem] min-w-0 flex-1 items-center justify-center text-center tracking-[0.02em] transition-colors disabled:opacity-70 sm:min-h-[5.25rem]",
                "whitespace-nowrap text-[clamp(1.125rem,3.8vw,1.625rem)] leading-none sm:text-[clamp(1.25rem,2.2vw,1.75rem)]",
                active
                  ? "relative z-[1] rounded-t-xl bg-primary px-1.5 py-4 text-primary-foreground sm:rounded-t-[0.875rem] sm:px-2 sm:py-5"
                  : "rounded-t-lg bg-background px-1.5 py-3.5 text-muted-foreground hover:bg-muted/50 hover:text-foreground sm:px-2 sm:py-[1.125rem]",
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="-mt-px w-full bg-primary pb-3.5 pt-[clamp(0.625rem,4%,1.75rem)] sm:pb-4 sm:pt-[clamp(0.75rem,4%,1.875rem)]">
        <form
          onSubmit={onSubmit}
          className={cn(
            "flex w-full items-stretch gap-0 px-3 sm:px-4",
            searchFieldFont.className,
          )}
        >
          <button
            type="submit"
            disabled={isPending}
            style={{ viewTransitionName: "primetime-search-bar" }}
            className={cn(
              "relative flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-full border border-primary-200/90 bg-white px-4 text-left transition-[transform,box-shadow,opacity,border-color] duration-200",
              "h-12 shadow-none hover:border-primary-300 hover:bg-white hover:shadow-[0_10px_36px_-16px_rgba(234,88,12,0.12)]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
              isPending &&
                "pointer-events-none scale-[0.985] opacity-80 motion-reduce:scale-100 motion-reduce:opacity-100",
            )}
          >
            <Search className="size-[1.125rem] shrink-0 text-primary" strokeWidth={2.25} aria-hidden />
            <span className="truncate text-[0.9375rem] font-medium text-muted-foreground">
              {chrome.searchPlaceholder}
            </span>
            <span className="pointer-events-none ml-auto hidden shrink-0 items-center gap-1 rounded-full bg-primary/12 px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wide text-primary sm:inline-flex">
              {chrome.searchBadge}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
