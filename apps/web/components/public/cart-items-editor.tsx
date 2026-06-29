"use client";

import { Trash2 } from "lucide-react";

import { QuantityStepper } from "@/components/shared/quantity-stepper";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { useCartStore } from "@/stores/cart";
import { cn } from "@/lib/utils";

/** Per-line server-validated pricing, keyed by `menuItemId`. */
export type ValidatedCartLine = {
  unitPriceMinor: number;
  lineTotalMinor: number;
};

type CartItemsEditorProps = {
  /** Server-validated prices keyed by menuItemId; falls back to stored price. */
  validatedLinesById?: Map<string, ValidatedCartLine>;
  /** Items the server flagged as unavailable for this order type. */
  unavailableIds?: Set<string>;
  currency: string;
  locale: string;
  /** `compact` for the cart drawer, `full` for the checkout page. */
  variant?: "compact" | "full";
  className?: string;
};

/**
 * Editable cart line items. Reads and mutates the cart store directly, so it
 * stays in sync everywhere it is mounted (drawer + checkout). Validated prices
 * are passed in by the caller (cart-validate or checkout-quote); when a line
 * has no validated entry yet we fall back to the stored unit price.
 */
export function CartItemsEditor({
  validatedLinesById,
  unavailableIds,
  currency,
  locale,
  variant = "full",
  className,
}: CartItemsEditorProps) {
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  if (!items.length) return null;

  return (
    <div className={cn("space-y-3", className)}>
      {items.map((item) => {
        const validated = validatedLinesById?.get(item.menuItemId);
        const unitPriceMinor = validated?.unitPriceMinor ?? item.priceMinor;
        const lineTotalMinor =
          validated?.lineTotalMinor ?? item.priceMinor * item.quantity;
        const isUnavailable = unavailableIds?.has(item.menuItemId) ?? false;

        if (variant === "compact") {
          return (
            <article
              key={item.menuItemId}
              className="flex items-center gap-3 rounded-2xl border border-primary-100 bg-card p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{item.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatMoney(unitPriceMinor, currency, locale)} each
                </p>
                {isUnavailable ? (
                  <p className="mt-1 text-xs font-medium text-amber-700">
                    Remove to continue.
                  </p>
                ) : null}
              </div>
              <QuantityStepper
                value={item.quantity}
                onChange={(next) => updateQuantity(item.menuItemId, next)}
                size="sm"
                showDeleteAtOne
              />
              <p className="w-16 shrink-0 text-right text-sm font-semibold tabular-nums">
                {formatMoney(lineTotalMinor, currency, locale)}
              </p>
            </article>
          );
        }

        return (
          <article
            key={item.menuItemId}
            className="rounded-2xl border border-primary-100 bg-card p-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-lg font-semibold">{item.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {item.kitchenName}
                </p>
                <p className="mt-2 text-sm font-medium">
                  {formatMoney(unitPriceMinor, currency, locale)} each
                </p>
                {isUnavailable ? (
                  <p className="mt-2 text-sm font-medium text-amber-700">
                    Remove this item before continuing.
                  </p>
                ) : null}
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => removeItem(item.menuItemId)}
                className="rounded-full text-muted-foreground"
                aria-label={`Remove ${item.name}`}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-4">
              <QuantityStepper
                value={item.quantity}
                onChange={(next) => updateQuantity(item.menuItemId, next)}
                showDeleteAtOne
              />
              <p className="text-base font-semibold tabular-nums">
                {formatMoney(lineTotalMinor, currency, locale)}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
