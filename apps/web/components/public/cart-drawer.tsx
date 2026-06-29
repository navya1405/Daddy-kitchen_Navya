"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, ChevronUp, Timer, UtensilsCrossed, X } from "lucide-react";

import { CartDrawerPanel } from "@/components/public/cart-drawer-panel";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  useCartOutletCode,
  useCartItemCount,
  useCartItems,
  useCartLastAdded,
  useCartSheetOpen,
  useClearCart,
  useSetCartSheetOpen,
  useCartSubtotalMinor,
} from "@/stores/cart";
import { useEtaMs } from "@/lib/use-eta-countdown";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { accentFont, condensedFont, displayFont } from "@/lib/fonts";
import { useLiveOrder, usePublicOrdersStore } from "@/stores/public-orders";

const barHead = displayFont;
const barAccent = accentFont;
const barChip = condensedFont;

type CartBottomSheetProps = {
  locale: string;
};

function formatEtaClock(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

/**
 * Above the tab bar: live order countdown (hero) or compact cart strip → cart page.
 */
export function CartBottomSheet({ locale }: CartBottomSheetProps) {
  const outletCode = useCartOutletCode();
  const items = useCartItems();
  const itemCount = useCartItemCount();
  const subtotalMinor = useCartSubtotalMinor();
  const lastAddedItem = useCartLastAdded();
  // Defensive: `lastAddedItem` can momentarily reference an item that was just
  // removed elsewhere; always resolve back through the live items list.
  const previewItem =
    (lastAddedItem &&
      items.find((i) => i.menuItemId === lastAddedItem.menuItemId)) ??
    items[items.length - 1] ??
    null;
  const clearCart = useClearCart();
  const setSheetOpen = useSetCartSheetOpen();
  const sheetOpen = useCartSheetOpen();
  const liveOrder = useLiveOrder();
  const clearLiveOrder = usePublicOrdersStore((s) => s.clearLiveOrder);
  const etaLeft = useEtaMs(liveOrder?.etaAt);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    if (liveOrder && etaLeft <= 0) {
      clearLiveOrder();
    }
  }, [liveOrder, etaLeft, clearLiveOrder]);

  const showLive = Boolean(liveOrder && etaLeft > 0);
  const showCart = Boolean(outletCode && previewItem && items.length > 0);

  // The draw-out cart is driven by store state; close it if the cart empties
  // (e.g. last item removed inside the drawer) so vaul releases the body lock.
  useEffect(() => {
    if (!showCart && sheetOpen) {
      setSheetOpen(false);
    }
  }, [showCart, sheetOpen, setSheetOpen]);

  if (!showLive && !showCart) {
    return null;
  }

  const currency = showLive
    ? liveOrder!.currency
    : (previewItem?.currency ?? "GBP");

  if (showLive) {
    const o = liveOrder!;
    return (
      <div className="relative isolate w-full">
        <div className="relative z-20 w-full">
          <div className="relative flex max-h-[6.5rem] w-full flex-col overflow-hidden rounded-2xl border border-primary-400/35 bg-primary shadow-lg ring-1 ring-primary-950/15 sm:max-h-[7rem] sm:rounded-3xl">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.12] via-transparent to-primary-950/25" />
            <Link
              href="/orders"
              onClick={() => setSheetOpen(false)}
              className={cn(
                "relative flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left sm:gap-4 sm:px-5 sm:py-3.5",
                "outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-primary",
              )}
            >
              <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-white/30 bg-white/15 sm:size-14">
                <Timer className="size-6 text-white" strokeWidth={2.25} />
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    barAccent.className,
                    "text-[0.7rem] font-semibold italic leading-none text-white/90 sm:text-xs",
                  )}
                >
                  Order incoming
                </p>
                <p
                  className={cn(
                    barHead.className,
                    "mt-1 truncate text-lg font-extrabold uppercase leading-none tracking-[0.04em] text-primary-foreground sm:text-xl",
                  )}
                >
                  {formatEtaClock(etaLeft)}
                </p>
                <p className="mt-1 truncate text-xs font-medium text-primary-foreground/85 sm:text-sm">
                  {o.outletName} · {o.itemCount} item
                  {o.itemCount === 1 ? "" : "s"}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span
                  className={cn(
                    barChip.className,
                    "rounded-full border border-white/35 bg-white/10 px-2 py-1 text-[0.6rem] uppercase tracking-[0.16em] text-primary-foreground",
                  )}
                >
                  {o.orderNumber}
                </span>
                <span className="text-sm font-bold text-primary-foreground sm:text-base">
                  {formatMoney(o.totalMinor, currency, locale)}
                </span>
                <ChevronRight className="size-4 text-white/90" aria-hidden />
              </div>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const otherItemCount = itemCount - (previewItem?.quantity ?? 0);

  return (
    <div className="relative isolate w-full">
      {/* The strip is the trigger; hide it while the drawer is open. */}
      <div className={cn("relative z-20 w-full", sheetOpen && "hidden")}>
        <div className="flex max-h-[5.5rem] w-full flex-col rounded-2xl border border-primary-400/35 bg-primary shadow-md ring-1 ring-primary-950/10 sm:rounded-3xl">
          <div className="relative flex w-full shrink-0 items-center gap-1.5 px-2 py-2 sm:gap-2 sm:px-4 sm:py-3 sm:pl-6 sm:pr-4">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-label="View cart"
              className={cn(
                "relative flex min-w-0 flex-1 items-center gap-3 rounded-xl py-1 pl-2 pr-1 text-left sm:py-0 sm:pl-0 sm:pr-0",
                "outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-primary",
              )}
            >
              <div className="absolute left-1/2 top-2 hidden h-1 w-10 -translate-x-1/2 rounded-full bg-white/35 sm:block" />

              <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-white/25 bg-white/15">
                <UtensilsCrossed className="size-5 text-white" />
              </div>

              <div className="min-w-0 flex-1 text-left">
                <p
                  className={cn(
                    barHead.className,
                    "truncate text-sm font-bold uppercase leading-tight tracking-wide text-primary-foreground sm:text-base",
                  )}
                >
                  {previewItem!.name}
                  {previewItem!.quantity > 1 && (
                    <span className="ml-1 font-semibold text-white/85">
                      ×{previewItem!.quantity}
                    </span>
                  )}
                </p>
                <p
                  className={cn(
                    barAccent.className,
                    "mt-0.5 truncate text-xs font-semibold italic text-white/85",
                  )}
                >
                  {otherItemCount > 0
                    ? `+${otherItemCount} more item${otherItemCount === 1 ? "" : "s"}`
                    : previewItem!.kitchenName}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="text-base font-bold text-primary-foreground">
                  {formatMoney(subtotalMinor, currency, locale)}
                </span>
                <ChevronUp className="size-4 text-white/90" aria-hidden />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/25 bg-white/15 text-white transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
              aria-label="Clear cart"
            >
              <X className="size-5" strokeWidth={2.25} />
            </button>
          </div>
        </div>
      </div>

      <Drawer
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        repositionInputs={false}
      >
        <DrawerContent className="mx-auto max-h-[85vh] w-full gap-0 px-0 pb-0 sm:max-w-lg sm:rounded-t-2xl">
          <DrawerTitle className="sr-only">Your cart</DrawerTitle>
          <DrawerDescription className="sr-only">
            Review and edit items before checkout.
          </DrawerDescription>
          <CartDrawerPanel locale={locale} />
        </DrawerContent>
      </Drawer>

      <Dialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear your cart?</DialogTitle>
            <DialogDescription>
              This will remove all items from your cart.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmClearOpen(false)}
            >
              Keep cart
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                clearCart();
                setConfirmClearOpen(false);
              }}
            >
              Clear cart
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
