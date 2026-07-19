"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock } from "lucide-react";
import {
  type PublicPreOrderSlotDto,
  PublicUpcomingPreOrderSlotsDtoSchema,
} from "@repo/shared";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { requestPublicApi } from "@/lib/api/public-fetch";
import { cn } from "@/lib/utils";
import { useRuntime } from "@/providers/runtime-provider";

type PreorderScheduleDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  outletCode: string | null;
  selectedDate: string | null;
  selectedSlot: string | null;
  minDate: string;
  maxDate: string;
  initialSlots?: PublicPreOrderSlotDto[];
  onConfirm: (selection: {
    date: string;
    slot: string;
    preOrderMode: "advance" | "pay_later";
  }) => void;
};

function formatRemaining(slot: PublicPreOrderSlotDto) {
  const advance = slot.remainingAdvanceSlots;
  const payLater = slot.remainingPayLaterSlots;
  if (advance == null && payLater == null) return "Slots available";
  const parts = [];
  if (advance != null) parts.push(`${advance} advance`);
  if (payLater != null) parts.push(`${payLater} pay later`);
  return parts.join(" · ");
}

function defaultPreOrderMode(slot: PublicPreOrderSlotDto | null) {
  const advanceAvailable =
    slot?.remainingAdvanceSlots == null || slot.remainingAdvanceSlots > 0;
  if (advanceAvailable) return "advance";
  return "pay_later";
}

function formatSlotDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

function formatSlotTime(value: string | null) {
  if (!value) return "Time to be confirmed";
  const [hoursText = "0", minutes = "00"] = value.split(":");
  const hours = Number.parseInt(hoursText, 10);
  if (Number.isNaN(hours)) return value;
  const period = hours >= 12 ? "pm" : "am";
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${minutes} ${period}`;
}

function formatSlotTiming(slot: PublicPreOrderSlotDto) {
  const dateLabel = formatSlotDate(slot.fulfillmentDate);
  return slot.slotTime
    ? `${dateLabel} at ${formatSlotTime(slot.slotTime)}`
    : dateLabel;
}

function sortSlotsByDateTime(slots: PublicPreOrderSlotDto[]) {
  return [...slots].sort(
    (a, b) =>
      a.fulfillmentDate.localeCompare(b.fulfillmentDate) ||
      (a.slotTime ?? "99:99").localeCompare(b.slotTime ?? "99:99") ||
      a.name.localeCompare(b.name),
  );
}

export function PreorderScheduleDialog({
  open,
  onOpenChange,
  outletCode,
  selectedDate,
  selectedSlot,
  minDate,
  maxDate,
  initialSlots = [],
  onConfirm,
}: PreorderScheduleDialogProps) {
  const runtime = useRuntime();
  const [date, setDate] = useState(selectedDate ?? minDate);
  const [slot, setSlot] = useState(selectedSlot ?? "");

  useEffect(() => {
    if (!open) return;
    setDate(selectedDate ?? minDate);
    setSlot(selectedSlot ?? "");
  }, [minDate, open, selectedDate, selectedSlot]);

  const upcomingSlotsQuery = useQuery({
    enabled: open && Boolean(outletCode),
    queryKey: [
      "public",
      "preorder-upcoming-slots",
      runtime.market,
      outletCode,
      minDate,
    ],
    queryFn: ({ signal }) => {
      const search = new URLSearchParams({ fromDate: minDate });
      return requestPublicApi({
        runtime,
        path: `/preorder/outlets/${encodeURIComponent(outletCode!)}/upcoming-slots?${search.toString()}`,
        schema: PublicUpcomingPreOrderSlotsDtoSchema,
        cache: "no-store",
        signal,
      });
    },
    refetchOnMount: "always",
    staleTime: 0,
  });

  const upcomingSlots = useMemo(
    () =>
      sortSlotsByDateTime(
        upcomingSlotsQuery.data?.slots ??
          (selectedDate === date ? initialSlots : []),
      ),
    [date, initialSlots, selectedDate, upcomingSlotsQuery.data?.slots],
  );
  const selectedDateSlots = useMemo(
    () => upcomingSlots.filter((entry) => entry.fulfillmentDate === date),
    [date, upcomingSlots],
  );
  const otherUpcomingSlots = useMemo(
    () => upcomingSlots.filter((entry) => entry.fulfillmentDate !== date),
    [date, upcomingSlots],
  );
  const selectedSlotDto = useMemo(
    () =>
      upcomingSlots.find(
        (entry) => entry.fulfillmentDate === date && entry.code === slot,
      ) ?? null,
    [date, slot, upcomingSlots],
  );

  const canConfirm = Boolean(date && slot && selectedSlotDto?.isBookingOpen);
  const renderSlotButton = (entry: PublicPreOrderSlotDto) => {
    const active = date === entry.fulfillmentDate && slot === entry.code;
    return (
      <button
        key={entry.id}
        type="button"
        disabled={!entry.isBookingOpen}
        onClick={() => {
          setDate(entry.fulfillmentDate);
          setSlot(entry.code);
        }}
        className={cn(
          "grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50",
          active
            ? "border-primary bg-primary text-primary-foreground shadow-sm"
            : "border-border bg-background hover:border-primary/50 hover:bg-primary/5",
        )}
      >
        <span className="min-w-0 text-sm font-extrabold leading-tight">
          {entry.name}
        </span>
        <span className="row-span-2 text-right text-base font-extrabold leading-tight">
          {formatSlotTime(entry.slotTime)}
        </span>
        <span className="text-xs font-bold opacity-75">
          {formatSlotDate(entry.fulfillmentDate)}
        </span>
        <span className="text-xs font-semibold opacity-80">
          {formatRemaining(entry)}
        </span>
        <span className="text-right text-[0.6875rem] font-medium opacity-75">
          {entry.bookingClosedReason ?? entry.cutoffLabel ?? "Booking open"}
        </span>
      </button>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-md"
      >
        <DialogHeader className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-b border-border px-4 py-4 pr-11 text-left sm:px-5">
          <div className="row-span-2 grid size-10 place-items-center rounded-xl bg-primary/12 text-primary">
            <CalendarClock className="size-5" strokeWidth={2.5} aria-hidden />
          </div>
          <DialogTitle className="text-lg font-extrabold leading-tight tracking-tight text-foreground sm:text-xl">
            When should we prepare your order?
          </DialogTitle>
          <DialogDescription className="text-sm leading-snug text-muted-foreground">
            Pick a date and preorder slot.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 px-4 py-4 sm:px-5">
          <label className="block space-y-1.5 text-sm font-semibold text-foreground">
            Date
            <input
              type="date"
              min={minDate}
              max={maxDate}
              value={date}
              onChange={(event) => {
                setDate(event.currentTarget.value);
                setSlot("");
              }}
              className="h-10 w-full rounded-xl border border-border bg-muted/45 px-3 text-sm font-medium outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
          </label>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">Slot</p>
            {upcomingSlotsQuery.isFetching ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            ) : upcomingSlots.length > 0 ? (
              <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
                <div className="space-y-2">
                  {selectedDateSlots.length > 0 ? (
                    <div className="grid gap-2">
                      {selectedDateSlots.map(renderSlotButton)}
                    </div>
                  ) : (
                    <p className="px-1 text-sm text-muted-foreground">
                      No slots left for this date. Pick one below or try another
                      day.
                    </p>
                  )}
                </div>

                {otherUpcomingSlots.length > 0 ? (
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      Other upcoming slots
                    </p>
                    <div className="grid gap-2">
                      {otherUpcomingSlots.map(renderSlotButton)}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="px-1 text-sm text-muted-foreground">
                No upcoming preorder slots are available right now. Try again
                later.
              </p>
            )}
          </div>

          {selectedSlotDto ? (
            <div className="rounded-xl border border-primary/25 bg-primary/8 px-3 py-2.5 text-sm text-primary">
              <span className="block text-xs font-bold uppercase tracking-wide opacity-80">
                Selected preorder slot
              </span>
              <span className="mt-0.5 block font-extrabold">
                {selectedSlotDto.name} · {formatSlotTiming(selectedSlotDto)}
              </span>
            </div>
          ) : null}

        </div>

        <DialogFooter className="-mx-0 -mb-0 flex-row justify-end gap-2 rounded-none border-t border-border bg-background/90 px-4 py-3 sm:px-5">
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-xl px-4 text-sm"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!canConfirm}
            className={cn(
              "h-9 rounded-xl px-4 text-sm font-semibold",
              !canConfirm &&
                "bg-primary/10 text-primary hover:bg-primary/10 disabled:opacity-100",
            )}
            onClick={() => {
              if (!canConfirm) return;
              onConfirm({
                date,
                slot,
                preOrderMode: defaultPreOrderMode(selectedSlotDto),
              });
            }}
          >
            {canConfirm ? "Confirm slot" : "Select a slot to continue browsing"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
