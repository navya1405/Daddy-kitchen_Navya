"use client";

import { ShoppingCart } from "lucide-react";

import { useCartStore } from "@/stores/cart";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AddToCartButtonProps = {
  outletCode: string;
  outletName: string;
  menuItemId: string;
  name: string;
  priceMinor: number;
  currency: string;
  kitchenId: string;
  kitchenName: string;
  variant?: "default" | "outline";
  size?: "sm" | "default" | "lg";
  /** Visible button label (screen reader still gets full context from `name`). */
  label?: string;
  showIcon?: boolean;
  className?: string;
};

export function AddToCartButton({
  outletCode,
  outletName,
  menuItemId,
  name,
  priceMinor,
  currency,
  kitchenId,
  kitchenName,
  variant = "default",
  size = "sm",
  label = "Add to cart",
  showIcon = true,
  className,
}: AddToCartButtonProps) {
  const addItem = useCartStore((s) => s.addItem);

  return (
    <Button
      variant={variant}
      size={size}
      className={cn("shadow-none", className)}
      aria-label={`Add ${name} to cart`}
      onClick={() =>
        addItem(outletCode, outletName, {
          menuItemId,
          name,
          priceMinor,
          currency,
          kitchenId,
          kitchenName,
        })
      }
    >
      {showIcon ? (
        <ShoppingCart className="size-4" aria-hidden />
      ) : null}
      {label}
    </Button>
  );
}
