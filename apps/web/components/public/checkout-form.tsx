"use client";

import Link from "next/link";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";

import { usePublicCartValidation } from "@/hooks/use-public-catalog";
import { formatMoney } from "@/lib/money";
import { useCartOutletCode, useCartStore } from "@/stores/cart";
import { Button } from "@/components/ui/button";

type CheckoutFormProps = {
  outletCode: string;
  outletName: string;
  locale: string;
  market: string;
};

export function CheckoutForm({
  outletCode,
  outletName,
  locale,
}: CheckoutFormProps) {
  const items = useCartStore((s) => s.items);
  const cartOutlet = useCartOutletCode();
  const removeItem = useCartStore((s) => s.removeItem);
  const [fulfillmentType, setFulfillmentType] = useState<"delivery" | "pickup">(
    "delivery",
  );

  const requestItems = useMemo(
    () => items.map(({ menuItemId, quantity, note }) => ({ menuItemId, quantity, note })),
    [items],
  );

  const validation = usePublicCartValidation({
    outletCode,
    enabled: cartOutlet === outletCode && requestItems.length > 0,
    body: {
      orderTiming: "instant",
      fulfillmentType,
      items: requestItems,
    },
  });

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

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="space-y-4">
        <header className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" asChild className="rounded-lg">
            <Link href={`/outlets/${outletCode}/cart`}>
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Checkout
            </p>
            <h1 className="text-2xl font-extrabold leading-tight">{outletName}</h1>
          </div>
        </header>

        <section className="rounded-3xl border border-primary-100 bg-card p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Fulfillment
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {(["delivery", "pickup"] as const).map((option) => {
              const active = option === fulfillmentType;

              return (
                <Button
                  key={option}
                  type="button"
                  variant={active ? "default" : "outline"}
                  onClick={() => setFulfillmentType(option)}
                  className="h-11 rounded-2xl capitalize"
                >
                  {option}
                </Button>
              );
            })}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            This page now uses the live cart validation API. Address, delivery quote, and order
            placement will land in the next step.
          </p>
        </section>

        {validation.isError ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            We could not validate this cart right now. Go back to cart and retry once the API is
            reachable again.
          </div>
        ) : null}

        {validation.data?.unavailableItems.length ? (
          <section className="rounded-3xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
            <p className="font-semibold">Some items must be removed before checkout can continue.</p>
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
          </section>
        ) : null}

        <section className="rounded-3xl border border-primary-100 bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                Validated items
              </p>
              <h2 className="mt-1 text-xl font-extrabold">Ready for the next API step</h2>
            </div>
            {validation.isFetching ? (
              <RefreshCw className="size-4 animate-spin text-muted-foreground" />
            ) : null}
          </div>

          <div className="mt-4 space-y-3">
            {(validation.data?.lines ?? []).map((line) => (
              <div
                key={line.menuItemId}
                className="flex items-center justify-between gap-4 rounded-2xl border border-primary-100 px-4 py-3"
              >
                <div>
                  <p className="font-semibold">{line.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Qty {line.quantity} · {formatMoney(line.unitPriceMinor, currency, locale)} each
                  </p>
                </div>
                <p className="font-semibold">
                  {formatMoney(line.lineTotalMinor, currency, locale)}
                </p>
              </div>
            ))}
          </div>
        </section>
      </section>

      <aside className="h-fit rounded-3xl border border-primary-100 bg-card p-5 shadow-sm lg:sticky lg:top-24">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Summary
        </p>
        <h2 className="mt-1 text-xl font-extrabold">Server-validated cart</h2>

        <div className="mt-5 space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-semibold">
              {formatMoney(validation.data?.subtotalMinor ?? 0, currency, locale)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              {fulfillmentType === "delivery" ? "Delivery minimum" : "Minimum order"}
            </span>
            <span className="font-semibold">
              {formatMoney(validation.data?.minimumOrderMinor ?? 0, currency, locale)}
            </span>
          </div>
        </div>

        {validation.data && !validation.data.minimumOrderMet ? (
          <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            This cart is below the current minimum for {fulfillmentType}. Delivery quote and order
            creation stay blocked until the cart is updated.
          </div>
        ) : null}

        <Button asChild variant="outline" className="mt-6 h-11 w-full rounded-2xl">
          <Link href={`/outlets/${outletCode}/cart`}>Back to cart</Link>
        </Button>

        <div className="mt-3 rounded-2xl border border-primary-100 bg-primary/5 p-4 text-sm text-muted-foreground">
          Checkout now reflects the live cart state. The next phase is `checkout/quote` and order
          placement APIs.
        </div>
      </aside>
    </div>
  );
}
