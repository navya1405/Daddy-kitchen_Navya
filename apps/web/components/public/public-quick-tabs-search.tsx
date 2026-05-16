"use client";

import { Bebas_Neue } from "next/font/google";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";

import {
  parsePublicQuickMode,
  PUBLIC_QUICK_TAB_OPTIONS,
  publicQuickModeToUrlMode,
  type PublicQuickMode,
} from "@/lib/public-quick-mode";
import { cn } from "@/lib/utils";

/** Condensed display face for fulfillment tabs (distinct from body UI). */
const fulfillmentTabFont = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  adjustFontFallback: true,
});

/** Fulfillment tabs (delivery / pre-order / takeaway). */
export function PublicQuickTabsSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const quickMode = parsePublicQuickMode(
    searchParams.get("mode") ?? searchParams.get("quick"),
  );

  const stripPreorder = useCallback((keys: URLSearchParams) => {
    keys.delete("date");
    keys.delete("slot");
    keys.delete("orderTiming");
  }, []);

  const replaceUrl = useCallback(
    (next: URLSearchParams) => {
      const isHome = pathname === "/" || pathname === "";
      const qs = next.toString();
      const target = isHome
        ? qs
          ? `/?${qs}`
          : "/"
        : qs
          ? `${pathname}?${qs}`
          : pathname;
      startTransition(() => {
        router.replace(target, { scroll: false });
      });
    },
    [pathname, router],
  );

  function setQuick(quick: PublicQuickMode) {
    const next = new URLSearchParams(searchParams.toString());
    const isHome = pathname === "/" || pathname === "";
    next.delete("quick");
    if (isHome && quick === "delivery") {
      next.delete("mode");
    } else {
      next.set("mode", publicQuickModeToUrlMode(quick));
    }
    if (quick !== "pre-order") {
      stripPreorder(next);
    }
    replaceUrl(next);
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
    </div>
  );
}
