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
  X,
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
<<<<<<< HEAD
  const {
    items,
    outletCode,
    outletName,
    itemCount,
    subtotalMinor,
    lastAddedItem,
    sheetOpen: expanded,
    setSheetOpen: setExpanded,
    updateQuantity,
    removeItem,
    dismissBottomDock,
  } = useCart();
=======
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
>>>>>>> 379dcf464970e3e4aeca071707d099236cf329b4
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
      {expanded && (
        <div
          className="fixed inset-0 z-40 bg-black/40"
          onClick={() => setExpanded(false)}
        />
      )}

<<<<<<< HEAD
      {/* Floated above tab bar by parent layout; full width inside max-w-6xl shell */}
      <div className="w-full">
=======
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
>>>>>>> 379dcf464970e3e4aeca071707d099236cf329b4
        <div
          className={cn(
            "flex w-full flex-col rounded-2xl border border-white/25 bg-[#FF7D29] transition-[max-height] duration-300 ease-out",
            expanded ? "max-h-[min(85vh,calc(100vh-8rem))]" : "max-h-[5.5rem]",
          )}
        >
          <div className="relative flex w-full shrink-0 items-center gap-1.5 px-2 py-2 sm:gap-2 sm:px-4 sm:py-3 sm:pl-6 sm:pr-4">
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="relative flex min-w-0 flex-1 items-center gap-3 rounded-xl py-1 pl-2 pr-1 text-left sm:py-0 sm:pl-0 sm:pr-0"
            >
              <div className="absolute left-1/2 top-2 hidden h-1 w-10 -translate-x-1/2 rounded-full bg-white/35 sm:block" />

              <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-white/25 bg-white/15">
                <UtensilsCrossed className="size-5 text-white" />
              </div>

              <div className="min-w-0 flex-1 text-left">
                <p className="truncate text-sm font-semibold leading-tight text-white">
                  {lastAddedItem?.name}
                  {lastAddedItem && lastAddedItem.quantity > 1 && (
                    <span className="ml-1 font-medium text-white/80">
                      ×{lastAddedItem.quantity}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 truncate text-xs font-medium text-white/85">
                  {otherItemCount > 0
                    ? `+${otherItemCount} more item${otherItemCount === 1 ? "" : "s"}`
                    : lastAddedItem?.kitchenName}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="text-base font-bold text-white">
                  {formatMoney(subtotalMinor, currency, locale)}
                </span>
                {expanded ? (
                  <ChevronDown className="size-4 text-white/90" />
                ) : (
                  <ChevronUp className="size-4 text-white/90" />
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => dismissBottomDock()}
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/25 bg-white/15 text-white transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FF7D29]"
              aria-label="Hide cart bar"
            >
              <X className="size-5" strokeWidth={2.25} />
            </button>
          </div>

          <div
            className={cn(
              "flex min-h-0 flex-1 flex-col overflow-hidden transition-opacity duration-200",
              expanded ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <div className="flex shrink-0 items-center justify-between border-t border-white/20 px-4 py-3 sm:px-6">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-white">
                  Your Cart
                </h2>
                {outletName && (
                  <p className="mt-0.5 text-xs font-medium text-white/85">
                    {outletName}
                  </p>
                )}
              </div>
              <span className="rounded-full border border-white/30 bg-white/15 px-2.5 py-0.5 text-xs font-bold text-white">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </span>
            </div>

            <ul className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 sm:px-6">
              {items.map((item) => (
                <li
                  key={item.menuItemId}
                  className="flex items-center gap-3 border-b border-white/15 py-3 last:border-b-0"
                >
                  <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10">
                    <UtensilsCrossed className="size-4 text-white" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">
                      {item.name}
                    </p>
                    <p className="truncate text-xs font-medium text-white/80">
                      {item.kitchenName}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateQuantity(item.menuItemId, item.quantity - 1);
                      }}
                      className="grid size-7 place-items-center rounded-lg border border-white/30 text-white/90 hover:bg-white/10"
                    >
                      <Minus className="size-3" />
                    </button>
                    <span className="w-5 text-center text-sm font-bold text-white">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateQuantity(item.menuItemId, item.quantity + 1);
                      }}
                      className="grid size-7 place-items-center rounded-lg border border-white/30 text-white/90 hover:bg-white/10"
                    >
                      <Plus className="size-3" />
                    </button>
                  </div>

                  <p className="w-16 shrink-0 text-right text-sm font-semibold text-white">
                    {formatMoney(
                      item.priceMinor * item.quantity,
                      item.currency,
                      locale,
                    )}
                  </p>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeItem(item.menuItemId);
                    }}
                    className="grid size-7 shrink-0 place-items-center rounded-lg text-white/80 hover:text-white"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>

            <div className="border-t border-white/20 px-4 py-4 sm:px-6">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-bold uppercase tracking-wide text-white/95">
                  Subtotal
                </span>
                <span className="text-lg font-bold text-white">
                  {formatMoney(subtotalMinor, currency, locale)}
                </span>
              </div>
              <Button
                asChild
                size="lg"
                className="w-full border-0 bg-white text-[0.9375rem] font-bold text-[#FF7D29] hover:bg-white/95 hover:text-[#ea580c]"
              >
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
      </div>
    </>
  );
}
