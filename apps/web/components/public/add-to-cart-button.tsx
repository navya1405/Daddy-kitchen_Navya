"use client";

import { ShoppingCart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCart } from "@/components/public/cart-provider";

type AddToCartButtonProps = {
  branchCode: string;
  branchName: string;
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
  branchCode,
  branchName,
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
        addItem(branchCode, branchName, {
          menuItemId,
          name,
          priceMinor,
          currency,
          kitchenId,
          kitchenName,
        })
      }
    >
      Add to Cart
    </Button>
  );
}
