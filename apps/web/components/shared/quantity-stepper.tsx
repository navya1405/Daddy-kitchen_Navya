"use client";

import * as React from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { MAX_ITEM_QUANTITY } from "@repo/shared";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  ADD_TAP_BTN_CLASS,
  ADD_TAP_BTN_LIGHT_CLASS,
  useAddTapFeedback,
} from "@/lib/add-tap-feedback";

interface QuantityStepperProps {
  /** Current quantity value */
  value: number;
  /** Callback when quantity changes */
  onChange: (value: number) => void;
  /** Minimum value (default: 0) */
  min?: number;
  /** Maximum value (default: MAX_ITEM_QUANTITY) */
  max?: number;
  /** Size variant */
  size?: "sm" | "md" | "lg";
  /** Show delete icon when quantity is 1 */
  showDeleteAtOne?: boolean;
  /** Disable the stepper */
  disabled?: boolean;
  /** Additional className */
  className?: string;
}

const sizeClasses = {
  sm: {
    container: "h-7 gap-0",
    button: "size-7",
    icon: "size-3",
    text: "text-xs min-w-5",
  },
  md: {
    container: "h-9 gap-0",
    button: "size-9",
    icon: "size-4",
    text: "text-sm min-w-6",
  },
  lg: {
    container: "h-11 gap-0",
    button: "size-11",
    icon: "size-5",
    text: "text-base min-w-8",
  },
};

/**
 * QuantityStepper - +/- quantity control for cart items
 */
export function QuantityStepper({
  value,
  onChange,
  min = 0,
  max = MAX_ITEM_QUANTITY,
  size = "md",
  showDeleteAtOne = false,
  disabled = false,
  className,
}: QuantityStepperProps) {
  const classes = sizeClasses[size];

  const handleDecrement = () => {
    if (value > min) {
      onChange(value - 1);
    }
  };

  const handleIncrement = () => {
    if (value < max) {
      onChange(value + 1);
    }
  };

  const incrementTap = useAddTapFeedback(320);

  const handleIncrementWithTap = () => {
    incrementTap.trigger();
    handleIncrement();
  };

  const isAtMin = value <= min;
  const isAtMax = value >= max;
  const showDelete = showDeleteAtOne && value === 1;

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border border-outline-ghost bg-background",
        classes.container,
        className,
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn(
          "rounded-full hover:bg-muted",
          classes.button,
          showDelete &&
            "text-destructive hover:text-destructive hover:bg-destructive/10",
        )}
        onClick={handleDecrement}
        disabled={disabled || isAtMin}
        aria-label={showDelete ? "Remove item" : "Decrease quantity"}
      >
        {showDelete ? (
          <Trash2 className={classes.icon} />
        ) : (
          <Minus className={classes.icon} />
        )}
      </Button>

      <span
        className={cn("text-center font-medium tabular-nums", classes.text)}
        aria-live="polite"
        aria-atomic="true"
      >
        {value}
      </span>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn(
          "rounded-full hover:bg-muted",
          classes.button,
          ADD_TAP_BTN_LIGHT_CLASS,
        )}
        onClick={handleIncrementWithTap}
        disabled={disabled || isAtMax}
        aria-label="Increase quantity"
        {...incrementTap.tapProps}
      >
        <Plus className={classes.icon} />
      </Button>
    </div>
  );
}

interface AddToCartButtonProps {
  /** Callback when clicked */
  onAdd: () => void;
  /** Size variant */
  size?: "sm" | "md" | "lg";
  /** Disable the button */
  disabled?: boolean;
  /** Additional className */
  className?: string;
}

/**
 * AddToCartButton - Initial add button that transforms to QuantityStepper
 */
export function AddToCartButton({
  onAdd,
  size = "md",
  disabled = false,
  className,
}: AddToCartButtonProps) {
  const heightClasses = {
    sm: "h-7 text-xs",
    md: "h-9 text-sm",
    lg: "h-11 text-base",
  };

  const addTap = useAddTapFeedback();

  return (
    <Button
      type="button"
      variant="outline"
      className={cn(
        ADD_TAP_BTN_CLASS,
        "relative overflow-hidden rounded-full border-primary text-primary hover:bg-primary hover:text-primary-foreground",
        heightClasses[size],
        className,
      )}
      onClick={() => {
        addTap.trigger();
        onAdd();
      }}
      disabled={disabled}
      {...addTap.tapProps}
    >
      <Plus className="mr-1 size-4" />
      Add
    </Button>
  );
}
