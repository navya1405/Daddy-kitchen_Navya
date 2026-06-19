"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock } from "lucide-react";
import {
  PublicPreorderHomeDtoSchema,
  type PublicPreOrderSlotDto,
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

  const slotsQuery = useQuery({
    enabled: open && Boolean(outletCode && date),
    queryKey: ["public", "preorder-slots", runtime.market, outletCode, date],
    queryFn: ({ signal }) => {
      const search = new URLSearchParams({ date });
      return requestPublicApi({
        runtime,
        path: `/preorder/outlets/${encodeURIComponent(outletCode!)}/home?${search.toString()}`,
        schema: PublicPreorderHomeDtoSchema,
        signal,
      });
    },
    staleTime: 30_000,
  });

  const slots = useMemo(
    () =>
      slotsQuery.data?.availableSlots ??
      (selectedDate === date ? initialSlots : []),
    [date, initialSlots, selectedDate, slotsQuery.data?.availableSlots],
  );
  const selectedSlotDto = useMemo(
    () => slots.find((entry) => entry.code === slot) ?? null,
    [slot, slots],
  );

  const canConfirm = Boolean(date && slot && selectedSlotDto?.isBookingOpen);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-md">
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
            {slotsQuery.isFetching ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            ) : slots.length > 0 ? (
              <div className="grid max-h-56 gap-2 overflow-y-auto pr-1">
                {slots.map((entry) => {
                  const active = slot === entry.code;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      disabled={!entry.isBookingOpen}
                      onClick={() => setSlot(entry.code)}
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50",
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "border-border bg-background hover:border-primary/50 hover:bg-primary/5",
                      )}
                    >
                      <span className="block text-sm font-extrabold">
                        {entry.name}
                      </span>
                      <span className="mt-0.5 block text-xs font-semibold opacity-80">
                        {formatRemaining(entry)}
                      </span>
                      <span className="mt-0.5 block text-[0.6875rem] font-medium opacity-75">
                        {entry.bookingClosedReason ??
                          entry.cutoffLabel ??
                          "Booking open"}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-background px-3 py-3 text-sm text-muted-foreground">
                No slots left for this date. Try another day.
              </div>
            )}
          </div>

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
            className="h-9 rounded-xl px-4 text-sm font-semibold"
            onClick={() => {
              if (!canConfirm) return;
              onConfirm({
                date,
                slot,
                preOrderMode: defaultPreOrderMode(selectedSlotDto),
              });
            }}
          >
            Confirm pre-order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
