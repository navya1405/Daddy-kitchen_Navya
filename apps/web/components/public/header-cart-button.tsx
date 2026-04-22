"use client";

import { ShoppingBag } from "lucide-react";

import { Button } from "@/components/ui/button";
<<<<<<< HEAD
import { useCart } from "@/components/public/cart-provider";
import { cn } from "@/lib/utils";

type HeaderCartButtonProps = {
  /** `dark` = solid black circle with white bag (mobile app chrome). */
  variant?: "default" | "dark";
  className?: string;
};

export function HeaderCartButton({
  variant = "default",
  className,
}: HeaderCartButtonProps) {
  const {
    itemCount,
    setSheetOpen,
    sheetOpen,
    bottomDockSuppressed,
    reopenBottomDock,
  } = useCart();
=======
import { useCartItemCount, useCartStore } from "@/stores/cart";

export function HeaderCartButton() {
  const itemCount = useCartItemCount();
  const sheetOpen = useCartStore((s) => s.sheetOpen);
  const setSheetOpen = useCartStore((s) => s.setSheetOpen);
>>>>>>> 379dcf464970e3e4aeca071707d099236cf329b4

  return (
    <Button
      size="icon-sm"
      aria-label="Cart"
      className={cn(
        "relative",
        variant === "dark" &&
          "size-11 shrink-0 rounded-full border-0 bg-[#1a1a1a] text-white shadow-sm hover:bg-[#2a2a2a] hover:text-white [&_svg]:size-[1.35rem]",
        className,
      )}
      onClick={() => {
        if (bottomDockSuppressed) {
          reopenBottomDock();
          setSheetOpen(true);
          return;
        }
        setSheetOpen(!sheetOpen);
      }}
    >
      <ShoppingBag />
      {itemCount > 0 && (
        <span
          className={cn(
            "absolute flex size-5 items-center justify-center rounded-full text-[0.65rem] font-bold text-white",
            variant === "dark"
              ? "-right-0.5 -top-0.5 bg-[#FF7D29]"
              : "-right-1 -top-1 bg-[#ff6600]",
          )}
        >
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      )}
    </Button>
  );
}
