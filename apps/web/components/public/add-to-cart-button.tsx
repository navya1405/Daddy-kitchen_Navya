"use client";

import { ShoppingCart } from "lucide-react";
import { useState } from "react";

import {
  DEFAULT_CART_MODE,
  cartModeLabel,
  cartModesMatch,
  type CartMode,
} from "@/lib/cart-mode";
import { useCartStore } from "@/stores/cart";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type AddToCartButtonProps = {
  outletCode: string;
  outletName: string;
  menuItemId: string;
  preOrderSlotId?: string | null;
  preOrderSlotItemId?: string | null;
  name: string;
  priceMinor: number;
  currency: string;
  kitchenId: string;
  kitchenName: string;
  variant?: "default" | "outline";
  size?: "sm" | "default" | "lg";
  cartMode?: CartMode;
  /** Visible button label (screen reader still gets full context from `name`). */
  label?: string;
  showIcon?: boolean;
  className?: string;
};

export function AddToCartButton({
  outletCode,
  outletName,
  menuItemId,
  preOrderSlotId = null,
  preOrderSlotItemId = null,
  name,
  priceMinor,
  currency,
  kitchenId,
  kitchenName,
  variant = "default",
  size = "sm",
  cartMode = DEFAULT_CART_MODE,
  label = "Add to cart",
  showIcon = true,
  className,
}: AddToCartButtonProps) {
  const addItem = useCartStore((s) => s.addItem);
  const items = useCartStore((s) => s.items);
  const currentOutletCode = useCartStore((s) => s.outletCode);
  const currentMode = useCartStore((s) => s.mode);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);

  const hasConflict =
    items.length > 0 &&
    (currentOutletCode !== outletCode ||
      !cartModesMatch(currentMode, cartMode));
  const conflictDescription =
    currentOutletCode !== outletCode
      ? `Your current cart will be cleared because this item is from ${outletName}.`
      : `Your current ${cartModeLabel(currentMode)} cart will be cleared because this item uses ${cartModeLabel(cartMode)}.`;

  function addCurrentItem() {
    addItem(outletCode, outletName, cartMode, {
      menuItemId,
      preOrderSlotId,
      preOrderSlotItemId,
      name,
      priceMinor,
      currency,
      kitchenId,
      kitchenName,
    });
  }

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={cn("shadow-none", className)}
        aria-label={`Add ${name} to cart`}
        onClick={() => {
          if (hasConflict) {
            setConfirmReplaceOpen(true);
            return;
          }
          addCurrentItem();
        }}
      >
        {showIcon ? <ShoppingCart className="size-4" aria-hidden /> : null}
        {label}
      </Button>

      <Dialog open={confirmReplaceOpen} onOpenChange={setConfirmReplaceOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Replace current cart?</DialogTitle>
            <DialogDescription>{conflictDescription}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmReplaceOpen(false)}
            >
              Keep cart
            </Button>
            <Button
              onClick={() => {
                addCurrentItem();
                setConfirmReplaceOpen(false);
              }}
            >
              Clear and add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
