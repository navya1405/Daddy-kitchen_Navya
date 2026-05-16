"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useTransition,
  type ChangeEvent,
} from "react";

import {
  defaultPreorderSlotForDay,
  earliestPreorderCalendarDay,
  eligibleSlotsForCalendarDay,
  isValidPreorderDateParam,
  latestPreorderCalendarDay,
  marketTimeZone,
} from "@/lib/pre-order-schedule";
import { parsePublicQuickMode } from "@/lib/public-quick-mode";
import { useRuntime } from "@/providers/runtime-provider";

/** Date + slot pickers; only renders when quick mode is "pre-order". */
export function PublicPreorderRow() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const runtime = useRuntime();
  const [isPending, startTransition] = useTransition();

  const quickMode = parsePublicQuickMode(
    searchParams.get("mode") ?? searchParams.get("quick"),
  );
  const tz = marketTimeZone(runtime.market);

  const minYmd = useMemo(
    () => earliestPreorderCalendarDay(tz, Date.now()),
    [tz],
  );
  const maxYmd = useMemo(
    () => latestPreorderCalendarDay(tz, Date.now()),
    [tz],
  );

  const upsertPreorder = useCallback(
    (draft: URLSearchParams, dateStr: string, slotStr: string) => {
      draft.set("date", dateStr);
      draft.set("slot", slotStr);
      draft.set("mode", "preorder");
      draft.delete("quick");
      draft.delete("orderTiming");
    },
    [],
  );

  const replaceUrl = useCallback(
    (next: URLSearchParams) => {
      const qs = next.toString();
      const target = qs ? `${pathname}?${qs}` : pathname;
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
    const eligible = dateRaw
      ? eligibleSlotsForCalendarDay(dateRaw, tz, now)
      : [];
    if (!eligible.includes(slotRaw)) {
      const pick = dateRaw ? defaultPreorderSlotForDay(dateRaw, tz, now) : null;
      if (pick) {
        slotRaw = pick;
        changed = true;
      }
    }

    if (changed && dateRaw && slotRaw) {
      upsertPreorder(draft, dateRaw, slotRaw);
      replaceUrl(draft);
    }
  }, [minYmd, quickMode, replaceUrl, searchParams, tz, upsertPreorder]);

  if (quickMode !== "pre-order") return null;

  const preorderDate = searchParams.get("date") ?? minYmd;
  const preorderSlots = eligibleSlotsForCalendarDay(preorderDate, tz, Date.now());

  function onDateChange(e: ChangeEvent<HTMLInputElement>) {
    const ymd = e.target.value;
    if (!ymd) return;
    const now = Date.now();
    if (!isValidPreorderDateParam(ymd, tz, now)) return;
    const slot =
      defaultPreorderSlotForDay(ymd, tz, now) ??
      eligibleSlotsForCalendarDay(ymd, tz, now)[0] ??
      "";
    if (!slot) return;
    const next = new URLSearchParams(searchParams.toString());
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

  return (
    <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 pb-2 sm:px-6">
      <input
        type="date"
        min={minYmd}
        max={maxYmd}
        value={preorderDate}
        onChange={onDateChange}
        disabled={isPending}
        aria-label="Pre-order date"
        className="h-10 flex-1 rounded-full border border-border bg-background px-4 text-sm font-medium text-foreground outline-none transition-colors focus-visible:border-primary/40 focus-visible:ring-2 focus-visible:ring-primary/20"
      />
      <select
        value={searchParams.get("slot") ?? ""}
        onChange={onSlotChange}
        disabled={isPending || preorderSlots.length === 0}
        aria-label="Pickup time"
        className="h-10 w-[8.5rem] shrink-0 rounded-full border border-border bg-background px-4 text-sm font-medium text-foreground outline-none transition-colors focus-visible:border-primary/40 focus-visible:ring-2 focus-visible:ring-primary/20"
      >
        {preorderSlots.map((hm) => (
          <option key={hm} value={hm}>
            {hm}
          </option>
        ))}
      </select>
    </div>
  );
}
