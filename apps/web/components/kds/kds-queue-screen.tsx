"use client";

import { useMemo } from "react";

import { Button } from "@/components/ui/button";

import { formatOrderRef } from "@/components/kds/kds-mock-data";
import { formatDuration } from "@/components/kds/kds-live-clock";

import { KdsFilterToolbar, useKdsOrderFilters } from "@/components/kds/kds-filters";

import { ChannelPill, TimingPill } from "@/components/kds/kds-tags";

import { useKdsWorkspace } from "@/components/kds/kds-workspace-context";

export function KdsQueueScreen() {
  const { queue, pullNextQueue, pullQueueOrder } = useKdsWorkspace();
  const filters = useKdsOrderFilters();

  const sorted = useMemo(
    () => [...queue].sort((a, b) => a.sequence - b.sequence),
    [queue],
  );
  const visible = useMemo(
    () => sorted.filter(filters.matchesFilters),
    [sorted, filters.matchesFilters],
  );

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

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE4D8] bg-white/60 px-4 py-3 md:px-8">
        <p className="text-sm font-semibold text-muted-foreground">
          {queue.length} orders waiting in queue
        </p>
        <Button
          className="rounded-full px-6 font-bold"
          type="button"
          onClick={pullNextQueue}
          disabled={queue.length === 0}
        >
          Pull Next →
        </Button>
      </div>

      <div className="px-4 py-6 md:px-8 md:py-8">
        <div className="flex gap-4 overflow-x-auto pb-4">
          {visible.map((order) => (
            <article
              key={order.id}
              className="min-w-[240px] max-w-[280px] flex-1 rounded-2xl border border-[#E0D5C5] bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
                  {order.sequence}
                </span>
                <div className="text-right">
                  <p className="text-lg font-bold">
                    {formatOrderRef(order.displayRef)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Wait: {formatDuration(order.waitingSeconds)}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <TimingPill timing={order.timing} />
                <ChannelPill channel={order.channel} />
              </div>
              <div className="my-3 border-t border-dashed border-border" />
              <ul className="space-y-1 text-sm">
                {order.items.map((line) => (
                  <li key={`${order.id}-${line.name}`}>
                    <span className="font-semibold">{line.qty}×</span>{" "}
                    {line.name}
                  </li>
                ))}
              </ul>
              <Button
                className="mt-5 w-full rounded-xl border-primary py-6 text-base font-bold text-primary hover:bg-primary/10"
                type="button"
                variant="outline"
                onClick={() => pullQueueOrder(order.id)}
              >
                Pull into Active
              </Button>
            </article>
          ))}
          {visible.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No orders waiting in queue.
            </p>
          ) : null}
        </div>
      </div>
    </>
  );
}
