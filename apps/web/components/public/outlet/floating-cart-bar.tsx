"use client";

import Link from "next/link";
import { Anton, Fraunces, Unbounded } from "next/font/google";
import { ShoppingBag, Timer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useEtaMs } from "@/lib/use-eta-countdown";
import {
  useCartItemCount,
  useCartStore,
  useCartSubtotalMinor,
  useSetCartSheetOpen,
} from "@/stores/cart";
import { useLiveOrder } from "@/stores/public-orders";

const barHead = Unbounded({
  subsets: ["latin"],
  weight: ["600", "800"],
  adjustFontFallback: true,
});

const barAccent = Fraunces({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["italic"],
  adjustFontFallback: true,
});

const barChip = Anton({
  subsets: ["latin"],
  weight: "400",
  adjustFontFallback: true,
});

function formatEtaClock(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

type FloatingCartBarProps = {
  outletCode: string;
  locale: string;
};

export function FloatingCartBar({ outletCode, locale }: FloatingCartBarProps) {
  const items = useCartStore((s) => s.items);
  const cartOutletCode = useCartStore((s) => s.outletCode);
  const setSheetOpen = useSetCartSheetOpen();
  const itemCount = useCartItemCount();
  const subtotalMinor = useCartSubtotalMinor();
  const liveOrder = useLiveOrder();
  const etaLeft = useEtaMs(liveOrder?.etaAt);

  const showLiveBar =
    liveOrder !== null && liveOrder.outletCode === outletCode && etaLeft > 0;

  const hasCart = Boolean(
    cartOutletCode === outletCode && itemCount > 0 && !showLiveBar,
  );

  if (!showLiveBar && !hasCart) {
    return null;
  }

  if (showLiveBar && liveOrder) {
    const o = liveOrder;
    return (
      <div className="fixed inset-x-0 bottom-4 z-40 px-4 sm:px-6">
        <Link
          href="/orders"
          onClick={() => setSheetOpen(false)}
          className="relative mx-auto flex max-w-3xl items-center gap-3 overflow-hidden rounded-3xl border border-primary-400/35 bg-primary p-3.5 text-left shadow-[0_18px_60px_rgb(0_0_0_/_0.2)] ring-1 ring-primary-950/15 backdrop-blur-sm sm:gap-4 sm:p-4"
        >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.1] via-transparent to-primary-950/25" />
          <div className="relative z-10 grid size-12 shrink-0 place-items-center rounded-2xl border border-white/30 bg-white/15 sm:size-14">
            <Timer className="size-6 text-white" strokeWidth={2.25} />
          </div>
          <div className="relative z-10 min-w-0 flex-1">
            <p
              className={cn(
                barAccent.className,
                "text-[0.7rem] font-semibold italic text-white/90 sm:text-xs",
              )}
            >
              Order incoming
            </p>
            <p
              className={cn(
                barHead.className,
                "mt-0.5 text-2xl font-extrabold uppercase tabular-nums tracking-wide text-primary-foreground sm:text-3xl",
              )}
            >
              {formatEtaClock(etaLeft)}
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-primary-foreground/85 sm:text-sm">
              {o.outletName} · {o.itemCount} item{o.itemCount === 1 ? "" : "s"}
            </p>
          </div>
          <div className="relative z-10 flex shrink-0 flex-col items-end gap-1">
            <span
              className={cn(
                barChip.className,
                "rounded-full border border-white/35 bg-white/10 px-2 py-1 text-[0.6rem] uppercase tracking-[0.14em] text-primary-foreground",
              )}
            >
              {o.orderNumber}
            </span>
            <span className="text-sm font-bold text-primary-foreground">
              {formatMoney(o.totalMinor, o.currency, locale)}
            </span>
          </div>
        </Link>
      </div>
    );
  }

  const currency = items[0]?.currency ?? "GBP";

  return (
    <div className="fixed inset-x-0 bottom-4 z-40 px-4 sm:px-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 rounded-[1.75rem] border border-primary-200/80 bg-card/95 p-3 shadow-[0_18px_60px_rgb(0_0_0_/_0.14)] backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-full bg-primary/12 text-primary">
            <ShoppingBag className="size-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">
              {itemCount} {itemCount === 1 ? "item" : "items"} in cart
            </p>
            <p className="text-sm text-muted-foreground">
              {formatMoney(subtotalMinor, currency, locale)}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            asChild
            className="flex-1 rounded-full sm:flex-none"
          >
            <Link
              href={`/outlets/${outletCode}/cart`}
              onClick={() => setSheetOpen(false)}
            >
              View cart
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            className="flex-1 rounded-full sm:flex-none"
          >
            <Link
              href={`/outlets/${outletCode}/cart`}
              onClick={() => setSheetOpen(false)}
            >
              Review & confirm
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
