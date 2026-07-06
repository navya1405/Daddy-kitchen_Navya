"use client";

import { Minus, Plus, ShoppingCart } from "lucide-react";
import type { ReactNode } from "react";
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
import {
  ADD_TAP_BTN_CLASS,
  ADD_TAP_BTN_LIGHT_CLASS,
  useAddTapFeedback,
} from "@/lib/add-tap-feedback";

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
  label?: ReactNode;
  showIcon?: boolean;
  /** Item is temporarily out of stock: render a disabled, non-orderable button. */
  unavailable?: boolean;
  className?: string;
  /**
   * Classes for the quantity stepper container (the +/- control shown once the
   * item is in the cart). Falls back to `className` when omitted. Useful when
   * the add trigger is a compact chip that shouldn't constrain the stepper.
   */
  stepperClassName?: string;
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
  unavailable = false,
  className,
  stepperClassName,
}: AddToCartButtonProps) {
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const items = useCartStore((s) => s.items);
  const currentOutletCode = useCartStore((s) => s.outletCode);
  const currentMode = useCartStore((s) => s.mode);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);
  const addTap = useAddTapFeedback();
  const incrementTap = useAddTapFeedback(320);

  // Quantity already in the cart for this exact item, but only when the cart's
  // outlet + fulfillment context matches this button's. A mismatch means adding
  // would replace the cart, so we keep showing the plain Add button instead.
  const matchesCartContext =
    currentOutletCode === outletCode && cartModesMatch(currentMode, cartMode);
  const quantity = matchesCartContext
    ? (items.find((i) => i.menuItemId === menuItemId)?.quantity ?? 0)
    : 0;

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

  function handleAdd() {
    if (hasConflict) {
      setConfirmReplaceOpen(true);
      return;
    }
    addTap.trigger();
    addCurrentItem();
  }

  function handleIncrement() {
    incrementTap.trigger();
    addCurrentItem();
  }

  if (unavailable) {
    return (
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled
        aria-label={`${name} is currently unavailable`}
        className={cn("shadow-none", className)}
      >
        Unavailable
      </Button>
    );
  }

  if (quantity > 0) {
    const stepHeight = { sm: "h-8", default: "h-9", lg: "h-11" }[size];
    const stepIcon = size === "sm" ? "size-3.5" : "size-4";
    return (
      <div
        className={cn(
          "inline-flex items-center justify-between rounded-lg border border-border bg-card shadow-none",
          stepHeight,
          stepperClassName ?? className,
        )}
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-full max-w-12 rounded-l-lg rounded-r-none hover:bg-muted"
          aria-label={`Remove one ${name}`}
          onClick={() => updateQuantity(menuItemId, quantity - 1)}
        >
          <Minus className={stepIcon} aria-hidden />
        </Button>
        <span className="min-w-6 text-center text-sm font-bold tabular-nums">
          {quantity}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(
            "size-full max-w-12 rounded-l-none rounded-r-lg hover:bg-muted",
            ADD_TAP_BTN_LIGHT_CLASS,
          )}
          aria-label={`Add one more ${name}`}
          onClick={handleIncrement}
          {...incrementTap.tapProps}
        >
          <Plus className={stepIcon} aria-hidden />
        </Button>
      </div>
    );
  }

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={cn(
          ADD_TAP_BTN_CLASS,
          "relative overflow-hidden shadow-none",
          className,
        )}
        aria-label={`Add ${name} to cart`}
        onClick={handleAdd}
        {...addTap.tapProps}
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
                addTap.trigger();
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
