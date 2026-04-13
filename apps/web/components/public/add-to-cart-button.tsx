"use client";

import { ShoppingCart } from "lucide-react";

import { useCart } from "@/components/public/cart-provider";
import { Button } from "@/components/ui/button";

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
  size?: "sm" | "default";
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
}: AddToCartButtonProps) {
  const { addItem } = useCart();

  return (
    <Button
      variant={variant}
      size={size}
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
      <ShoppingCart className="size-4" />
      Add to cart
    </Button>
  );
}
