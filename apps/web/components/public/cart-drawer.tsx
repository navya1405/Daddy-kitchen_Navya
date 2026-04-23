"use client";

import Link from "next/link";
import { ChevronRight, UtensilsCrossed, X } from "lucide-react";

import {
  useCartOutletCode,
  useCartItemCount,
  useCartItems,
  useCartLastAdded,
  useDismissCartBottomDock,
  useSetCartSheetOpen,
  useCartSubtotalMinor,
} from "@/stores/cart";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type CartBottomSheetProps = {
  locale: string;
};

/**
 * Compact cart strip above the tab bar; tap opens full cart page.
 */
export function CartBottomSheet({ locale }: CartBottomSheetProps) {
  const outletCode = useCartOutletCode();
  const items = useCartItems();
  const itemCount = useCartItemCount();
  const subtotalMinor = useCartSubtotalMinor();
  const lastAddedItem = useCartLastAdded();
  /** `lastAddedItem` is not persisted; after reload use first line item for preview. */
  const previewItem = lastAddedItem ?? items[0] ?? null;
  const dismissBottomDock = useDismissCartBottomDock();
  const setSheetOpen = useSetCartSheetOpen();
  const currency = previewItem?.currency ?? "GBP";
  const otherItemCount = itemCount - (previewItem?.quantity ?? 0);

  if (!outletCode || !previewItem || items.length === 0) {
    return null;
  }

  const cartHref = `/outlets/${outletCode}/cart`;

  return (
    <div className="relative isolate w-full">
      <div className="relative z-20 w-full">
        <div className="flex max-h-[5.5rem] w-full flex-col rounded-2xl border border-white/25 bg-primary">
          <div className="relative flex w-full shrink-0 items-center gap-1.5 px-2 py-2 sm:gap-2 sm:px-4 sm:py-3 sm:pl-6 sm:pr-4">
            <Link
              href={cartHref}
              onClick={() => setSheetOpen(false)}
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
                <p className="truncate text-sm font-semibold leading-tight text-white">
                  {previewItem.name}
                  {previewItem.quantity > 1 && (
                    <span className="ml-1 font-medium text-white/80">
                      ×{previewItem.quantity}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 truncate text-xs font-medium text-white/85">
                  {otherItemCount > 0
                    ? `+${otherItemCount} more item${otherItemCount === 1 ? "" : "s"}`
                    : previewItem.kitchenName}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="text-base font-bold text-white">
                  {formatMoney(subtotalMinor, currency, locale)}
                </span>
                <ChevronRight className="size-4 text-white/90" aria-hidden />
              </div>
            </Link>

            <button
              type="button"
              onClick={() => dismissBottomDock()}
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/25 bg-white/15 text-white transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
              aria-label="Hide cart bar"
            >
              <X className="size-5" strokeWidth={2.25} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
