"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

import type { KdsIncomingOrder } from "@/components/kds/kds-mock-data";
import {
  KDS_CANT_FULFIL_REASONS,
  formatOrderRef,
  itemLineSummary,
} from "@/components/kds/kds-mock-data";

import { KdsFilterToolbar, useKdsOrderFilters } from "@/components/kds/kds-filters";

import { ChannelPill, TimingPill } from "@/components/kds/kds-tags";

import { KDS_BASE_PATH } from "@/components/kds/kds-routes";
import { useKdsWorkspace } from "@/components/kds/kds-workspace-context";

export function KdsIncomingScreen() {
  const { incoming, acceptIncoming, removeIncoming } = useKdsWorkspace();
  const filters = useKdsOrderFilters();
  const [rejectTarget, setRejectTarget] = useState<KdsIncomingOrder | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState<
    (typeof KDS_CANT_FULFIL_REASONS)[number] | ""
  >("");
  const [rejectNotes, setRejectNotes] = useState("");

  const visible = useMemo(
    () => incoming.filter(filters.matchesFilters),
    [incoming, filters.matchesFilters],
  );

  function submitCantFulfil() {
    if (!rejectTarget || !rejectReason) {
      return;
    }
    removeIncoming({
      id: rejectTarget.id,
      reason: rejectReason,
      notes: rejectNotes,
    });
    setRejectTarget(null);
    setRejectReason("");
    setRejectNotes("");
  }

  return (
    <>
      <KdsFilterToolbar
        category={filters.category}
        onCategory={filters.onCategory}
        channelFilters={filters.channelFilters}
        toggleChannel={filters.toggleChannel}
        timingFilters={filters.timingFilters}
        toggleTiming={filters.toggleTiming}
      />

      <div className="px-4 py-6 md:px-8 md:py-8">
        <p className="flex items-center gap-2 text-sm font-semibold text-sky-800">
          <span className="inline-block size-2 rounded-full bg-sky-500" />
          {visible.length} new orders waiting
        </p>

        <div className="mt-4 flex gap-4 overflow-x-auto pb-4">
          {visible.map((order) => (
            <article
              key={order.id}
              className="min-w-[260px] max-w-[300px] flex-1 rounded-2xl border-2 border-sky-600/40 bg-white p-4 shadow-sm"
            >
              <header className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold">
                  {formatOrderRef(order.displayRef)}
                </span>
              </header>
              <div className="mt-3 flex flex-wrap gap-2">
                <TimingPill timing={order.timing} />
                <ChannelPill channel={order.channel} />
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                {order.items.map((line) => (
                  <li key={`${order.id}-${line.name}`}>
                    <span className="font-semibold">{line.qty}x</span>{" "}
                    {line.name}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">
                Received {order.receivedMinutesAgo}m ago
              </p>
              <div className="mt-6 grid gap-2">
                <Button
                  className="w-full rounded-xl py-6 text-base font-semibold"
                  size="lg"
                  type="button"
                  onClick={() => acceptIncoming(order.id)}
                >
                  Accept
                </Button>
                <Button
                  className="w-full rounded-xl border-foreground py-6 text-base font-semibold"
                  variant="outline"
                  type="button"
                  onClick={() => {
                    setRejectTarget(order);
                    setRejectReason("");
                    setRejectNotes("");
                  }}
                >
                  Can&apos;t Fulfil
                </Button>
              </div>
            </article>
          ))}
          {visible.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No incoming orders match the selected filters.
            </p>
          ) : null}
        </div>

        <section className="mt-10 rounded-xl border border-dashed border-[#CCC2B4] bg-white/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE4D8] pb-3">
            <p className="text-sm font-bold">Today&apos;s Pre-Orders</p>
            <p className="text-xs font-medium text-muted-foreground">
              0 booked today
            </p>
          </div>
          <div className="mt-8 flex min-h-[120px] items-center justify-center text-center text-sm text-muted-foreground">
            No pre-orders confirmed for today · Check the Pre-Orders tab for
            upcoming bookings.
          </div>
          <Button asChild className="mt-4 rounded-full" variant="outline">
            <Link href={`${KDS_BASE_PATH}/pre-orders`}>Open Pre-Orders</Link>
          </Button>
        </section>
      </div>

      <Dialog
        open={!!rejectTarget}
        onOpenChange={(open) => {
          if (!open) {
            setRejectTarget(null);
          }
        }}
      >
        <DialogContent className="max-w-lg border-none p-6 ring-2 ring-destructive/30 sm:max-w-lg">
          <div className="h-1 w-full rounded-t-lg bg-destructive" aria-hidden />
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              Can&apos;t Fulfil Order
            </DialogTitle>
          </DialogHeader>
          {rejectTarget ? (
            <div className="grid gap-4">
              <div className="rounded-xl bg-[#F3EBDC] px-4 py-2 text-sm font-semibold">
                {formatOrderRef(rejectTarget.displayRef)}
              </div>
              <div className="rounded-xl bg-[#F5EFE3] px-4 py-3 text-sm leading-relaxed text-muted-foreground">
                {itemLineSummary(rejectTarget.items)}
              </div>

              <div className="grid gap-3">
                <span className="text-sm font-bold">
                  Reason for not fulfilling
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {KDS_CANT_FULFIL_REASONS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setRejectReason(reason)}
                      className={`rounded-xl border px-3 py-3 text-left text-xs font-semibold transition ${
                        rejectReason === reason
                          ? "border-primary bg-primary/10 text-foreground ring-2 ring-primary/40"
                          : "border-[#DDD3C5] bg-[#FAF6EF] hover:border-primary/40"
                      }`}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-bold" htmlFor="kds-notes">
                  Additional notes (optional)
                </label>
                <Textarea
                  id="kds-notes"
                  className="min-h-[100px] rounded-xl border-[#DDD3C5] bg-[#FAF6EF]"
                  placeholder="Describe the issue so the customer can be informed..."
                  value={rejectNotes}
                  onChange={(event) => setRejectNotes(event.target.value)}
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  className="flex-1 rounded-xl bg-[#EDE4D6] px-4 py-6 text-foreground"
                  type="button"
                  variant="secondary"
                  onClick={() => setRejectTarget(null)}
                >
                  Go Back
                </Button>
                <Button
                  className="flex-[2] rounded-xl bg-destructive px-4 py-6 text-base font-bold text-white hover:bg-destructive/90"
                  disabled={!rejectReason}
                  type="button"
                  onClick={submitCantFulfil}
                >
                  Submit &amp; Notify Customer
                </Button>
              </div>
              <p className="flex items-start gap-2 text-xs text-muted-foreground">
                <span aria-hidden className="text-base">
                  ⚠️
                </span>
                Customer will be notified automatically by SMS &amp; email.
              </p>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
