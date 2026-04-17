"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  useCartItemCount,
  useCartStore,
  useCartSubtotalMinor,
} from "@/stores/cart";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type CartBottomSheetProps = {
  locale: string;
};

export function CartBottomSheet({ locale }: CartBottomSheetProps) {
  const pathname = usePathname();
  const items = useCartStore((s) => s.items);
  const outletCode = useCartStore((s) => s.outletCode);
  const outletName = useCartStore((s) => s.outletName);
  const lastAddedItem = useCartStore((s) => s.lastAddedItem);
  const expanded = useCartStore((s) => s.sheetOpen);
  const setExpanded = useCartStore((s) => s.setSheetOpen);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const itemCount = useCartItemCount();
  const subtotalMinor = useCartSubtotalMinor();
  const currency = items[0]?.currency ?? "GBP";
  const otherItemCount = itemCount - (lastAddedItem?.quantity ?? 0);
  const isOutletPage = /^\/outlets\/[^/]+$/.test(pathname);

  useEffect(() => {
    if (expanded) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [expanded]);

  if (items.length === 0) {
    return null;
  }

  if (isOutletPage && !expanded) {
    return null;
  }

  return (
    <>
      {/* Backdrop — only when expanded */}
      {expanded && (
        <div
          className="fixed inset-0 z-40 bg-black/40 transition-opacity"
          onClick={() => setExpanded(false)}
        />
      )}

      {/* Bottom Sheet */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-3xl bg-white shadow-[0_-8px_30px_rgb(0_0_0_/_0.12)] transition-[max-height] duration-300 ease-out",
          expanded ? "max-h-[85vh]" : "max-h-[5.5rem]",
        )}
      >
        {!isOutletPage ? (
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="flex w-full items-center gap-3 px-4 py-3 sm:px-6"
          >
            <div className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-border" />

            <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#fff6e9]">
              <UtensilsCrossed className="size-5 text-[#ff6600]" />
            </div>

            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-semibold leading-tight">
                {lastAddedItem?.name}
                {lastAddedItem && lastAddedItem.quantity > 1 && (
                  <span className="ml-1 text-muted-foreground">
                    ×{lastAddedItem.quantity}
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {otherItemCount > 0
                  ? `+${otherItemCount} more item${otherItemCount === 1 ? "" : "s"}`
                  : lastAddedItem?.kitchenName}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="text-base font-bold text-foreground">
                {formatMoney(subtotalMinor, currency, locale)}
              </span>
              {expanded ? (
                <ChevronDown className="size-4 text-muted-foreground" />
              ) : (
                <ChevronUp className="size-4 text-muted-foreground" />
              )}
            </div>
          </button>
        ) : null}

        {/* ── Expanded content ── */}
        <div
          className={cn(
            "flex flex-1 flex-col overflow-hidden transition-opacity duration-200",
            expanded ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-t border-border/60 px-4 py-3 sm:px-6">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.18em]">
                Your Cart
              </h2>
              {outletName && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {outletName}
                </p>
              )}
            </div>
            <span className="rounded-full bg-[#fff6e9] px-2.5 py-0.5 text-xs font-bold text-[#ff6600]">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </span>
          </div>

          {/* Items list */}
          <ul className="flex-1 overflow-y-auto px-4 pb-4 sm:px-6">
            {items.map((item) => (
              <li
                key={item.menuItemId}
                className="flex items-center gap-3 border-b border-border/40 py-3 last:border-b-0"
              >
                {/* Thumbnail */}
                <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#fff6e9]">
                  <UtensilsCrossed className="size-4 text-[#ff6600]" />
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.kitchenName}
                  </p>
                </div>

                {/* Qty controls */}
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateQuantity(item.menuItemId, item.quantity - 1);
                    }}
                    className="grid size-7 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-secondary"
                  >
                    <Minus className="size-3" />
                  </button>
                  <span className="w-5 text-center text-sm font-bold">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateQuantity(item.menuItemId, item.quantity + 1);
                    }}
                    className="grid size-7 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-secondary"
                  >
                    <Plus className="size-3" />
                  </button>
                </div>

                {/* Price */}
                <p className="w-16 shrink-0 text-right text-sm font-semibold">
                  {formatMoney(
                    item.priceMinor * item.quantity,
                    item.currency,
                    locale,
                  )}
                </p>

                {/* Remove */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeItem(item.menuItemId);
                  }}
                  className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:text-red-500"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>

          {/* Footer */}
          <div className="border-t border-border/60 px-4 py-4 sm:px-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wide">
                Subtotal
              </span>
              <span className="text-lg font-bold">
                {formatMoney(subtotalMinor, currency, locale)}
              </span>
            </div>
            <Button asChild className="w-full" size="lg">
              <Link
                href={`/outlets/${outletCode}/checkout`}
                onClick={() => setExpanded(false)}
              >
                Proceed to Checkout
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
