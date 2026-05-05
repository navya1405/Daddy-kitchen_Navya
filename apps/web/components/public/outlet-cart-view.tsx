"use client";

import Link from "next/link";
import { ArrowLeft, Minus, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useMemo } from "react";

import { usePublicCartValidation } from "@/hooks/use-public-catalog";
import { formatMoney } from "@/lib/money";
import {
  useCartOutletCode,
  useCartStore,
  useCartSubtotalMinor,
} from "@/stores/cart";
import { Button } from "@/components/ui/button";

type OutletCartViewProps = {
  outletCode: string;
  outletName: string;
  locale: string;
  market: string;
};

export function OutletCartView({
  outletCode,
  outletName,
  locale,
}: OutletCartViewProps) {
  const items = useCartStore((s) => s.items);
  const cartOutlet = useCartOutletCode();
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const subtotalMinor = useCartSubtotalMinor();

  const requestItems = useMemo(
    () => items.map(({ menuItemId, quantity, note }) => ({ menuItemId, quantity, note })),
    [items],
  );

  const validation = usePublicCartValidation({
    outletCode,
    enabled: cartOutlet === outletCode && requestItems.length > 0,
    body: {
      orderTiming: "instant",
      fulfillmentType: "delivery",
      items: requestItems,
    },
  });

  const validatedLinesById = useMemo(
    () => new Map((validation.data?.lines ?? []).map((line) => [line.menuItemId, line])),
    [validation.data?.lines],
  );

  if (!items.length || cartOutlet !== outletCode) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
        <p className="text-lg text-muted-foreground">Your cart is empty</p>
        <Button asChild className="rounded-full bg-primary hover:bg-primary/90">
          <Link href={`/outlets/${outletCode}`}>
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to menu
          </Link>
        </Button>
      </div>
    );
  }

  const currency = validation.data?.currencyCode ?? items[0]?.currency ?? "INR";
  const hasUnavailableItems = (validation.data?.unavailableItems.length ?? 0) > 0;
  const canProceed = !validation.isFetching && !hasUnavailableItems;

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="space-y-4">
        <header className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" asChild className="rounded-lg">
            <Link href={`/outlets/${outletCode}`}>
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Cart
            </p>
            <h1 className="text-2xl font-extrabold leading-tight">{outletName}</h1>
          </div>
        </header>

        {validation.isError ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            We could not validate the latest cart state right now. You can still edit the cart
            and retry.
          </div>
        ) : null}

        {validation.data?.unavailableItems.length ? (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-semibold">Some items are no longer available for delivery.</p>
            <div className="mt-3 space-y-2">
              {validation.data.unavailableItems.map((item) => {
                const stored = items.find((cartItem) => cartItem.menuItemId === item.menuItemId);

                return (
                  <div
                    key={item.menuItemId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white px-3 py-2"
                  >
                    <div>
                      <p className="font-semibold">{stored?.name ?? "Unavailable item"}</p>
                      <p className="text-xs text-amber-900/80">{item.reason}</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeItem(item.menuItemId)}
                      className="rounded-full"
                    >
                      Remove
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="space-y-3">
          {items.map((item) => {
            const validated = validatedLinesById.get(item.menuItemId);
            const isUnavailable = validation.data?.unavailableItems.some(
              (entry) => entry.menuItemId === item.menuItemId,
            );
            const lineTotalMinor = validated?.lineTotalMinor ?? item.priceMinor * item.quantity;
            const unitPriceMinor = validated?.unitPriceMinor ?? item.priceMinor;

            return (
              <article
                key={item.menuItemId}
                className="rounded-2xl border border-primary-100 bg-card p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-semibold">{item.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{item.kitchenName}</p>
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
                  <div className="flex items-center gap-1 rounded-full border border-border bg-background p-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => updateQuantity(item.menuItemId, item.quantity - 1)}
                      className="rounded-full"
                      aria-label={`Remove one ${item.name}`}
                    >
                      <Minus className="size-4" />
                    </Button>
                    <span className="min-w-8 text-center text-sm font-semibold">
                      {item.quantity}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)}
                      className="rounded-full"
                      aria-label={`Add one ${item.name}`}
                    >
                      <Plus className="size-4" />
                    </Button>
                  </div>

                  <p className="text-base font-semibold">
                    {formatMoney(lineTotalMinor, currency, locale)}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <aside className="h-fit rounded-3xl border border-primary-100 bg-card p-5 shadow-sm lg:sticky lg:top-24">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Order summary
            </p>
            <h2 className="mt-1 text-xl font-extrabold">Review before checkout</h2>
          </div>
          {validation.isFetching ? (
            <RefreshCw className="size-4 animate-spin text-muted-foreground" />
          ) : null}
        </div>

        <div className="mt-5 space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Items</span>
            <span className="font-semibold">{items.length}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Current subtotal</span>
            <span className="font-semibold">
              {formatMoney(validation.data?.subtotalMinor ?? subtotalMinor, currency, locale)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Delivery minimum</span>
            <span className="font-semibold">
              {formatMoney(validation.data?.minimumOrderMinor ?? 0, currency, locale)}
            </span>
          </div>
        </div>

        {validation.data && !validation.data.minimumOrderMet ? (
          <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            Add more items or switch to pickup at checkout to continue.
          </div>
        ) : null}

        {canProceed ? (
          <Button asChild className="mt-6 h-11 w-full rounded-2xl">
            <Link href={`/outlets/${outletCode}/checkout`}>Proceed to checkout</Link>
          </Button>
        ) : (
          <Button disabled className="mt-6 h-11 w-full rounded-2xl">
            Proceed to checkout
          </Button>
        )}

        <p className="mt-3 text-xs text-muted-foreground">
          Prices and availability are rechecked again on the checkout page before order
          placement APIs are added.
        </p>
      </aside>
    </div>
  );
}
