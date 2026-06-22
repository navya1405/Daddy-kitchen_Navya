"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CalendarClock } from "lucide-react";
import { marketDefaults } from "@repo/shared";
import type {
  PublicHomeBannerDto,
  PublicPreOrderSlotDto,
} from "@/lib/public-api";

import { HomeHero } from "@/components/public/home-hero";
import { PreorderHero } from "@/components/public/preorder-hero";
import { PreorderScheduleDialog } from "@/components/public/preorder-schedule-dialog";
import {
  earliestPreorderCalendarDay,
  latestPreorderCalendarDay,
} from "@/lib/pre-order-schedule";
import { getSelectedOutlet } from "@/lib/storage/selected-outlet";
import { setPreorderSelection } from "@/lib/storage/preorder-selection";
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
  selectedPreOrderMode?: "advance" | "pay_later" | null;
  preorderSlots?: PublicPreOrderSlotDto[];
  banners?: PublicHomeBannerDto[];
};

export function HomeEntry({
  quickMode,
  fallbackOutletCode,
  selectedPreorderDate = null,
  selectedPreorderSlot = null,
  selectedPreOrderMode = null,
  preorderSlots = [],
  banners = [],
}: HomeEntryProps) {
  const router = useRouter();
  const runtime = useRuntime();
  const openDialog = useOutletSelectorStore((s) => s.openDialog);
  const [persistedCode, setPersistedCode] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);

  const modeQs = useMemo(() => {
    if (quickMode === "delivery") return "";
    const params = new URLSearchParams({
      mode: publicQuickModeToUrlMode(quickMode),
    });
    if (quickMode === "pre-order" && selectedPreorderDate) {
      params.set("date", selectedPreorderDate);
      if (selectedPreorderSlot) params.set("slot", selectedPreorderSlot);
      params.set("preOrderMode", selectedPreOrderMode ?? "advance");
    }
    return `?${params.toString()}`;
  }, [quickMode, selectedPreOrderMode, selectedPreorderDate, selectedPreorderSlot]);

  useEffect(() => {
    const stored = getSelectedOutlet(runtime.market);
    if (stored) {
      setPersistedCode(stored.selectedOutletCode);
    } else {
      openDialog();
    }
    setHydrated(true);
  }, [runtime.market, openDialog]);

  useEffect(() => {
    if (!hydrated || quickMode !== "pre-order") return;
    if (!selectedPreorderDate || !selectedPreorderSlot) {
      setScheduleDialogOpen(true);
    }
  }, [hydrated, quickMode, selectedPreorderDate, selectedPreorderSlot]);

  function handleOrderRequest() {
    if (
      quickMode === "pre-order" &&
      (!selectedPreorderDate || !selectedPreorderSlot)
    ) {
      setScheduleDialogOpen(true);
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
  const scheduleOutletCode = persistedCode ?? fallbackOutletCode;

  const selectedSlotDto = useMemo(() => {
    if (!selectedPreorderDate || !selectedPreorderSlot) return null;
    return (
      preorderSlots.find(
        (entry) =>
          entry.fulfillmentDate === selectedPreorderDate &&
          entry.code === selectedPreorderSlot,
      ) ?? null
    );
  }, [preorderSlots, selectedPreorderDate, selectedPreorderSlot]);

  function confirmPreorder(selection: {
    date: string;
    slot: string;
    preOrderMode: "advance" | "pay_later";
  }) {
    const params = new URLSearchParams({
      mode: "preorder",
      date: selection.date,
      slot: selection.slot,
      preOrderMode: selection.preOrderMode,
    });
    // Remember it so switching tabs and coming back restores the slot.
    setPreorderSelection(selection);
    setScheduleDialogOpen(false);
    router.replace(`/?${params.toString()}`, { scroll: false });
  }

  return (
    <>
      {quickMode === "pre-order" ? (
        <>
          <PreorderHero
            selectedDate={selectedPreorderDate}
            selectedSlot={selectedSlotDto}
            preOrderMode={selectedPreOrderMode}
            orderHref={orderHref}
            onOrderRequest={hydrated ? handleOrderRequest : undefined}
            onEditSlot={() => setScheduleDialogOpen(true)}
            variant="merged"
          />

          <button
            type="button"
            onClick={() => setScheduleDialogOpen(true)}
            className="fixed bottom-28 right-5 z-40 inline-flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/25 ring-1 ring-primary-foreground/25 transition hover:scale-105 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:bottom-24 sm:right-[calc(50%-33rem)]"
            aria-label="Edit preorder date and slot"
            title="Edit preorder date and slot"
          >
            <CalendarClock className="size-5" strokeWidth={2.5} aria-hidden />
          </button>
        </>
      ) : (
        <HomeHero
          orderHref={orderHref}
          onOrderRequest={hydrated ? handleOrderRequest : undefined}
          quickMode={quickMode}
          variant="merged"
          banners={banners}
        />
      )}

      <PreorderScheduleDialog
        open={scheduleDialogOpen}
        onOpenChange={setScheduleDialogOpen}
        outletCode={scheduleOutletCode}
        selectedDate={selectedPreorderDate}
        selectedSlot={selectedPreorderSlot}
        minDate={minPreorderDate}
        maxDate={maxPreorderDate}
        initialSlots={preorderSlots}
        onConfirm={confirmPreorder}
      />
    </>
  );
}
