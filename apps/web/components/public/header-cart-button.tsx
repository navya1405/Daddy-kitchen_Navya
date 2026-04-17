"use client";

import { ShoppingBag } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCartItemCount, useCartStore } from "@/stores/cart";

export function HeaderCartButton() {
  const itemCount = useCartItemCount();
  const sheetOpen = useCartStore((s) => s.sheetOpen);
  const setSheetOpen = useCartStore((s) => s.setSheetOpen);

  return (
    <Button
      size="icon-sm"
      aria-label="Cart"
      className="relative"
      onClick={() => setSheetOpen(!sheetOpen)}
    >
      <ShoppingBag />
      {itemCount > 0 && (
        <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-[#ff6600] text-[0.65rem] font-bold text-white">
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      )}
    </Button>
  );
}
