"use client";

import { Bebas_Neue, Outfit } from "next/font/google";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useTransition,
  type ChangeEvent,
  type FormEvent,
} from "react";

import { Search } from "lucide-react";

import {
  defaultPreorderSlotForDay,
  earliestPreorderCalendarDay,
  eligibleSlotsForCalendarDay,
  isValidPreorderDateParam,
  latestPreorderCalendarDay,
  marketTimeZone,
} from "@/lib/pre-order-schedule";
import { HOME_FULFILLMENT } from "@/lib/home-fulfillment-content";
import {
  parsePublicQuickMode,
  PUBLIC_QUICK_TAB_OPTIONS,
  type PublicQuickMode,
} from "@/lib/public-quick-mode";
import { cn } from "@/lib/utils";
import { useRuntime } from "@/providers/runtime-provider";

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
  const runtime = useRuntime();
  const [isPending, startTransition] = useTransition();

  const quickMode = parsePublicQuickMode(searchParams.get("quick"));
  const chrome = HOME_FULFILLMENT[quickMode];

  const tz = marketTimeZone(runtime.market);

  const minYmd = useMemo(
    () => earliestPreorderCalendarDay(tz, Date.now()),
    [tz],
  );
  const maxYmd = useMemo(
    () => latestPreorderCalendarDay(tz, Date.now()),
    [tz],
  );

  function stripPreorder(keys: URLSearchParams) {
    keys.delete("date");
    keys.delete("slot");
    keys.delete("orderTiming");
  }

  const upsertPreorder = useCallback(
    (draft: URLSearchParams, dateStr: string, slotStr: string) => {
      draft.set("date", dateStr);
      draft.set("slot", slotStr);
      draft.set("orderTiming", "pre_order");
    },
    [],
  );

  const replaceUrl = useCallback(
    (next: URLSearchParams) => {
      const isHome = pathname === "/" || pathname === "";
      const qs = next.toString();
      const target =
        isHome ? (qs ? `/?${qs}` : "/") : qs ? `${pathname}?${qs}` : pathname;
      startTransition(() => {
        router.replace(target, { scroll: false });
      });
    },
    [pathname, router],
  );

  useEffect(() => {
    if (quickMode !== "pre-order") return;
    const now = Date.now();
    const draft = new URLSearchParams(searchParams.toString());
    let dateRaw = draft.get("date");
    let changed = false;

    if (!dateRaw || !isValidPreorderDateParam(dateRaw, tz, now)) {
      dateRaw = minYmd;
      changed = true;
    }

    let slotRaw = draft.get("slot") ?? "";
    const eligible =
      dateRaw ?
        eligibleSlotsForCalendarDay(dateRaw, tz, now)
      : [];
    if (!eligible.includes(slotRaw)) {
      const pick = dateRaw ?
        defaultPreorderSlotForDay(dateRaw, tz, now)
      : null;
      if (pick) {
        slotRaw = pick;
        changed = true;
      }
    }

    if (changed && dateRaw && slotRaw) {
      upsertPreorder(draft, dateRaw, slotRaw);
      replaceUrl(draft);
    }
  }, [
    minYmd,
    quickMode,
    replaceUrl,
    searchParams,
    tz,
    upsertPreorder,
  ]);

  const goExplore = useCallback(() => {
    const p = new URLSearchParams();
    p.set("quick", quickMode);
    if (quickMode === "pre-order") {
      const d = searchParams.get("date");
      const s = searchParams.get("slot") ?? "";
      if (d) {
        p.set("date", d);
        if (s) p.set("slot", s);
        p.set("orderTiming", "pre_order");
      }
    }
    const url = `/search/explore?${p.toString()}`;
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
  }, [quickMode, router, searchParams, startTransition]);

  function setQuick(quick: PublicQuickMode) {
    const next = new URLSearchParams(searchParams.toString());
    const isHome = pathname === "/" || pathname === "";
    if (isHome && quick === "delivery") {
      next.delete("quick");
    } else {
      next.set("quick", quick);
    }
    if (quick !== "pre-order") {
      stripPreorder(next);
    }
    replaceUrl(next);
  }

  function onDateChange(e: ChangeEvent<HTMLInputElement>) {
    const ymd = e.target.value;
    if (!ymd) return;
    const now = Date.now();
    const next = new URLSearchParams(searchParams.toString());
    if (!isValidPreorderDateParam(ymd, tz, now)) return;
    const slot =
      defaultPreorderSlotForDay(ymd, tz, now) ??
      eligibleSlotsForCalendarDay(ymd, tz, now)[0] ??
      "";
    if (!slot) return;
    upsertPreorder(next, ymd, slot);
    replaceUrl(next);
  }

  function onSlotChange(e: ChangeEvent<HTMLSelectElement>) {
    const slot = e.target.value;
    const dateStr = searchParams.get("date");
    if (!dateStr) return;
    const next = new URLSearchParams(searchParams.toString());
    upsertPreorder(next, dateStr, slot);
    replaceUrl(next);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    goExplore();
  }

  const preorderDate =
    quickMode === "pre-order" ? (searchParams.get("date") ?? minYmd) : null;
  const preorderSlots =
    preorderDate ?
      eligibleSlotsForCalendarDay(preorderDate, tz, Date.now())
    : [];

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
            "flex w-full flex-col gap-2 px-3 sm:flex-row sm:items-stretch sm:gap-2 sm:px-4",
            searchFieldFont.className,
          )}
        >
          {quickMode === "pre-order" ?
            <>
              <input
                type="date"
                min={minYmd}
                max={maxYmd}
                value={preorderDate ?? ""}
                onChange={onDateChange}
                disabled={isPending}
                aria-label="Pre-order date"
                className="h-12 w-full shrink-0 rounded-full border border-primary-200/90 bg-white px-4 text-[0.9375rem] font-medium text-foreground shadow-none outline-none ring-primary/25 transition-[box-shadow,border-color] focus-visible:ring-2 sm:h-[3.125rem] sm:w-[min(100%,13rem)]"
              />
              <select
                value={searchParams.get("slot") ?? ""}
                onChange={onSlotChange}
                disabled={isPending || preorderSlots.length === 0}
                aria-label="Pickup time"
                className="h-12 w-full shrink-0 rounded-full border border-primary-200/90 bg-white px-4 text-[0.9375rem] font-medium text-foreground shadow-none outline-none ring-primary/25 transition-[box-shadow,border-color] focus-visible:ring-2 sm:h-[3.125rem] sm:max-w-[8.75rem]"
              >
                {preorderSlots.map((hm) => (
                  <option key={hm} value={hm}>
                    {hm}
                  </option>
                ))}
              </select>
            </>
          : null}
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
