"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import {
  useCartItemCount,
  useCartStore,
  useCartSubtotalMinor,
  useSetCartSheetOpen,
} from "@/stores/cart";

type FloatingCartBarProps = {
  outletCode: string;
  locale: string;
};

export function FloatingCartBar({
  outletCode,
  locale,
}: FloatingCartBarProps) {
  const items = useCartStore((s) => s.items);
  const cartOutletCode = useCartStore((s) => s.outletCode);
  const setSheetOpen = useSetCartSheetOpen();
  const itemCount = useCartItemCount();
  const subtotalMinor = useCartSubtotalMinor();

  if (cartOutletCode !== outletCode || itemCount === 0) {
    return null;
  }

  const currency = items[0]?.currency ?? "GBP";

  return (
    <div className="fixed inset-x-0 bottom-4 z-40 px-4 sm:px-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 rounded-[1.75rem] border border-border/70 bg-card/95 p-3 shadow-[0_18px_60px_rgb(0_0_0_/_0.16)] backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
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
          <Button variant="outline" size="sm" asChild className="flex-1 rounded-full sm:flex-none">
            <Link
              href={`/outlets/${outletCode}/cart`}
              onClick={() => setSheetOpen(false)}
            >
              View cart
            </Link>
          </Button>
          <Button asChild size="sm" className="flex-1 rounded-full sm:flex-none">
            <Link href={`/outlets/${outletCode}/checkout`}>Checkout</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
