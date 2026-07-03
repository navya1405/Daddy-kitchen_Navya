"use client";

import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  useCartItemCount,
  useCartOutletCode,
  useSetCartSheetOpen,
} from "@/stores/cart";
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
  const itemCount = useCartItemCount();
  const outletCode = useCartOutletCode();
  const setSheetOpen = useSetCartSheetOpen();

  return (
    <Button
      size="icon-sm"
      aria-label="Cart"
      className={cn(
        "relative",
        variant === "dark" &&
          "size-11 shrink-0 rounded-full border-0 bg-foreground text-background shadow-sm hover:bg-foreground/90 hover:text-background [&_svg]:size-[1.35rem]",
        className,
      )}
      onClick={() => {
        if (itemCount === 0 || !outletCode) {
          toast("Your cart is empty", {
            description: "Add items to get started",
            style: {
              background: "#2563eb",
              color: "#ffffff",
              border: "none",
              borderRadius: "12px",
            },
            descriptionClassName: "!text-white/80",
          });
          return;
        }
        setSheetOpen(true);
      }}
    >
      <ShoppingBag />
      {itemCount > 0 && (
        <span
          className={cn(
            "absolute flex size-5 items-center justify-center rounded-full bg-primary text-[0.65rem] font-bold text-primary-foreground",
            variant === "dark" ? "-right-0.5 -top-0.5" : "-right-1 -top-1",
          )}
        >
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      )}
    </Button>
  );
}
