"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { marketDefaults } from "@repo/shared";
import type { PublicPreOrderSlotDto } from "@/lib/public-api";

import { HomeHero } from "@/components/public/home-hero";
import {
  earliestPreorderCalendarDay,
  latestPreorderCalendarDay,
} from "@/lib/pre-order-schedule";
import { getSelectedOutlet } from "@/lib/storage/selected-outlet";
import { useRuntime } from "@/providers/runtime-provider";
import { useOutletSelectorStore } from "@/stores/outlet-selector";
import {
  publicQuickModeToUrlMode,
  type PublicQuickMode,
} from "@/lib/public-quick-mode";

type HomeEntryProps = {
  quickMode: PublicQuickMode;
  fallbackOutletCode: string | null;
  selectedPreorderDate?: string | null;
  selectedPreorderSlot?: string | null;
  preorderSlots?: PublicPreOrderSlotDto[];
};

function formatRemaining(slot: PublicPreOrderSlotDto) {
  const advance = slot.remainingAdvanceSlots;
  const payLater = slot.remainingPayLaterSlots;
  if (advance == null && payLater == null) return "Capacity available";
  const parts = [];
  if (advance != null) parts.push(`${advance} advance`);
  if (payLater != null) parts.push(`${payLater} pay later`);
  return parts.join(" · ");
}

export function HomeEntry({
  quickMode,
  fallbackOutletCode,
  selectedPreorderDate = null,
  selectedPreorderSlot = null,
  preorderSlots = [],
}: HomeEntryProps) {
  const router = useRouter();
  const runtime = useRuntime();
  const openDialog = useOutletSelectorStore((s) => s.openDialog);
  const [persistedCode, setPersistedCode] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const modeQs = useMemo(() => {
    if (quickMode === "delivery") return "";
    const params = new URLSearchParams({
      mode: publicQuickModeToUrlMode(quickMode),
    });
    if (quickMode === "pre-order" && selectedPreorderDate) {
      params.set("date", selectedPreorderDate);
      if (selectedPreorderSlot) params.set("slot", selectedPreorderSlot);
    }
    return `?${params.toString()}`;
  }, [quickMode, selectedPreorderDate, selectedPreorderSlot]);

  useEffect(() => {
    const stored = getSelectedOutlet(runtime.market);
    if (stored) {
      setPersistedCode(stored.selectedOutletCode);
    } else {
      openDialog();
    }
    setHydrated(true);
  }, [runtime.market, openDialog]);

  function handleOrderRequest() {
    if (
      quickMode === "pre-order" &&
      (!selectedPreorderDate || !selectedPreorderSlot)
    ) {
      document.getElementById("preorder-slot-picker")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    if (persistedCode) {
      router.push(`/outlets/${persistedCode}${modeQs}`);
      return;
    }
    openDialog();
  }

  // While hydrating, fall back to a sensible href so SSR + first paint match.
  const orderHref = persistedCode
    ? `/outlets/${persistedCode}${modeQs}`
    : fallbackOutletCode
      ? `/outlets/${fallbackOutletCode}${modeQs}`
      : "/search";

  const today = Date.now();
  const timeZone = marketDefaults[runtime.market].timezone;
  const minPreorderDate = earliestPreorderCalendarDay(timeZone, today);
  const maxPreorderDate = latestPreorderCalendarDay(timeZone, today);

  function updatePreorderDate(date: string) {
    const params = new URLSearchParams({ mode: "preorder" });
    if (date) params.set("date", date);
    router.replace(`/?${params.toString()}`, { scroll: false });
  }

  function updatePreorderSlot(slot: string) {
    if (!selectedPreorderDate) return;
    const params = new URLSearchParams({
      mode: "preorder",
      date: selectedPreorderDate,
      slot,
    });
    router.replace(`/?${params.toString()}`, { scroll: false });
  }

  return (
    <>
      <HomeHero
        orderHref={orderHref}
        onOrderRequest={hydrated ? handleOrderRequest : undefined}
        quickMode={quickMode}
        variant="merged"
      />

      {quickMode === "pre-order" ? (
        <section
          id="preorder-slot-picker"
          className="border-t border-primary-200 bg-card px-4 py-4 sm:px-5 sm:py-5"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 space-y-2">
              <p className="text-[0.625rem] font-bold uppercase tracking-[0.2em] text-primary">
                Choose fulfilment
              </p>
              <h2 className="text-lg font-extrabold tracking-tight text-primary-950">
                Select a date and pickup window before browsing preorder dishes.
              </h2>
              <p className="text-sm font-medium text-muted-foreground">
                Slot availability is checked against live preorder capacity.
              </p>
            </div>

            <label className="flex w-full flex-col gap-1.5 text-sm font-semibold text-primary-950 sm:max-w-56">
              Fulfilment date
              <input
                type="date"
                min={minPreorderDate}
                max={maxPreorderDate}
                value={selectedPreorderDate ?? ""}
                onChange={(event) =>
                  updatePreorderDate(event.currentTarget.value)
                }
                className="h-11 rounded-xl border border-primary-200 bg-background px-3 text-sm font-semibold outline-none ring-primary/20 transition focus:ring-4"
              />
            </label>
          </div>

          {selectedPreorderDate ? (
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {preorderSlots.length > 0 ? (
                preorderSlots.map((slot) => {
                  const selected = selectedPreorderSlot === slot.code;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!slot.isBookingOpen}
                      onClick={() => updatePreorderSlot(slot.code)}
                      className={
                        selected
                          ? "rounded-2xl border border-primary bg-primary p-3 text-left text-primary-foreground shadow-sm"
                          : "rounded-2xl border border-primary-200 bg-background p-3 text-left text-primary-950 transition hover:border-primary disabled:cursor-not-allowed disabled:opacity-55"
                      }
                    >
                      <span className="block text-sm font-extrabold">
                        {slot.name}
                      </span>
                      <span className="mt-1 block text-xs font-semibold opacity-80">
                        {formatRemaining(slot)}
                      </span>
                      <span className="mt-1 block text-[0.6875rem] font-medium opacity-75">
                        {slot.bookingClosedReason ??
                          slot.cutoffLabel ??
                          "Booking open"}
                      </span>
                    </button>
                  );
                })
              ) : (
                <p className="rounded-2xl border border-dashed border-primary-200 bg-background p-4 text-sm font-medium text-muted-foreground sm:col-span-2 lg:col-span-4">
                  No preorder windows are open for this date yet. Try another
                  date.
                </p>
              )}
            </div>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
