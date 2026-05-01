"use client";

import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";

import type {
  KdsCategory,
  KdsFulfillmentChannel,
  KdsIncomingOrder,
  KdsTiming,
} from "@/components/kds/kds-mock-data";

const CATEGORY_ORDER: KdsCategory[] = [
  "all",
  "bites",
  "treat",
  "diet",
  "bowls",
  "weekend",
  "indian",
];

const CHANNEL_ORDER: KdsFulfillmentChannel[] = [
  "delivery",
  "pickup",
  "walk-in",
];

const TIMINGS: KdsTiming[] = ["instant", "pre-order"];

export function KdsFilterToolbar({
  category,
  onCategory,
  channelFilters,
  toggleChannel,
  timingFilters,
  toggleTiming,
}: {
  category: KdsCategory;
  onCategory: (value: KdsCategory) => void;
  channelFilters: Set<KdsFulfillmentChannel>;
  toggleChannel: (value: KdsFulfillmentChannel) => void;
  timingFilters: Set<KdsTiming>;
  toggleTiming: (value: KdsTiming) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 border-b border-[#EDE4D8] bg-white/80 px-4 py-3 md:px-8">
      {CATEGORY_ORDER.map((slug) => (
        <button
          key={slug}
          type="button"
          onClick={() => onCategory(slug)}
          className={cn(
            "rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition",
            category === slug
              ? "bg-primary text-primary-foreground"
              : "border border-[#E8DCC9] bg-white text-muted-foreground hover:text-foreground",
          )}
        >
          {slug}
        </button>
      ))}
      <span
        className="hidden h-6 w-px self-center bg-border sm:block"
        aria-hidden
      />
      {CHANNEL_ORDER.map((channel) => (
        <button
          key={channel}
          type="button"
          onClick={() => toggleChannel(channel)}
          className={cn(
            "rounded-full px-3 py-1.5 text-xs font-semibold capitalize",
            channelFilters.size === 0 || channelFilters.has(channel)
              ? channel === "delivery"
                ? "bg-teal-50 text-teal-700 ring-1 ring-teal-600/30"
                : channel === "pickup"
                  ? "bg-sky-50 text-sky-700 ring-1 ring-sky-600/30"
                  : "bg-orange-50 text-orange-700 ring-1 ring-orange-500/40"
              : "text-muted-foreground line-through opacity-50",
          )}
        >
          {channel === "delivery"
            ? "Delivery"
            : channel === "pickup"
              ? "Pickup"
              : "Walk-in"}
        </button>
      ))}
      {TIMINGS.map((timing) => (
        <button
          key={timing}
          type="button"
          onClick={() => toggleTiming(timing)}
          className={cn(
            "rounded-full px-3 py-1.5 text-xs font-semibold capitalize",
            timingFilters.size === 0 || timingFilters.has(timing)
              ? timing === "instant"
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/30"
                : "bg-teal-50 text-teal-800 ring-1 ring-teal-600/30"
              : "text-muted-foreground line-through opacity-50",
          )}
        >
          {timing === "instant" ? "Instant" : "Pre-Order"}
        </button>
      ))}
    </div>
  );
}

export function useKdsOrderFilters() {
  const [category, setCategory] = useState<KdsCategory>("all");
  const [channelFilters, setChannelFilters] = useState<
    Set<KdsFulfillmentChannel>
  >(() => new Set(CHANNEL_ORDER));
  const [timingFilters, setTimingFilters] = useState<Set<KdsTiming>>(
    () => new Set(TIMINGS),
  );

  function toggleChannel(channel: KdsFulfillmentChannel) {
    setChannelFilters((previous) => {
      const next = new Set(previous);
      if (next.has(channel)) {
        next.delete(channel);
      } else {
        next.add(channel);
      }
      if (next.size === 0) {
        return new Set(CHANNEL_ORDER);
      }
      return next;
    });
  }

  function toggleTiming(timing: KdsTiming) {
    setTimingFilters((previous) => {
      const next = new Set(previous);
      if (next.has(timing)) {
        next.delete(timing);
      } else {
        next.add(timing);
      }
      if (next.size === 0) {
        return new Set(TIMINGS);
      }
      return next;
    });
  }

  const matchesFilters = useMemo(
    () =>
      (order: {
        categories: KdsIncomingOrder["categories"];
        channel: KdsFulfillmentChannel;
        timing: KdsTiming;
      }) => {
        if (category !== "all" && !order.categories.includes(category)) {
          return false;
        }
        if (channelFilters.size && !channelFilters.has(order.channel)) {
          return false;
        }
        if (timingFilters.size && !timingFilters.has(order.timing)) {
          return false;
        }
        return true;
      },
    [category, channelFilters, timingFilters],
  );

  return {
    category,
    onCategory: setCategory,
    channelFilters,
    toggleChannel,
    timingFilters,
    toggleTiming,
    matchesFilters,
  };
}
