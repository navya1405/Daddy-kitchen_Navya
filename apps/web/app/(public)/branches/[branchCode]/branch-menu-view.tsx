"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useMemo, useState } from "react";

import type { V0GuestOrderRequest } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BranchMenu } from "@/lib/public-api";
import { formatMoney } from "@/lib/money";

type BranchMenuViewProps = {
  apiBaseUrl: string;
  locale: string;
  market: "UK" | "IN";
  branchMenu: BranchMenu;
};

type CartLine = {
  menuItemId: string;
  name: string;
  kitchenName: string;
  unitPriceMinor: number;
  quantity: number;
};

type CheckoutFormState = {
  guestName: string;
  guestPhone: string;
  guestEmail: string;
};

const defaultCheckoutFormState: CheckoutFormState = {
  guestName: "",
  guestPhone: "",
  guestEmail: "",
};

function formatPaymentProviderLabel(paymentProvider: "stripe" | "razorpay") {
  return paymentProvider === "stripe" ? "Stripe" : "Razorpay";
}

export function BranchMenuView({
  apiBaseUrl,
  locale,
  market,
  branchMenu,
}: BranchMenuViewProps) {
  const router = useRouter();
  const [activeKitchenId, setActiveKitchenId] = useState(
    branchMenu.kitchens[0]?.id ?? "",
  );
  const [cartLines, setCartLines] = useState<CartLine[]>([]);
  const [checkoutForm, setCheckoutForm] = useState<CheckoutFormState>(
    defaultCheckoutFormState,
  );
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activeKitchen =
    branchMenu.kitchens.find((kitchen) => kitchen.id === activeKitchenId) ??
    branchMenu.kitchens[0] ??
    null;

  const cartSummary = useMemo(() => {
    const subtotalMinor = cartLines.reduce(
      (sum, line) => sum + line.unitPriceMinor * line.quantity,
      0,
    );
    const taxRate = branchMenu.market.taxMode === "VAT" ? 0.2 : 0.05;
    const taxMinor = Math.round(subtotalMinor * taxRate);
    const totalMinor = subtotalMinor + taxMinor;
    const kitchensInvolved = Array.from(
      new Set(cartLines.map((line) => line.kitchenName)),
    );

    return { subtotalMinor, taxMinor, totalMinor, kitchensInvolved };
  }, [branchMenu.market.taxMode, cartLines]);

  function addToCart(nextLine: Omit<CartLine, "quantity">) {
    setCheckoutError(null);
    setCartLines((currentLines) => {
      const existingLine = currentLines.find(
        (line) => line.menuItemId === nextLine.menuItemId,
      );

      if (!existingLine) {
        return [...currentLines, { ...nextLine, quantity: 1 }];
      }

      return currentLines.map((line) =>
        line.menuItemId === nextLine.menuItemId
          ? { ...line, quantity: line.quantity + 1 }
          : line,
      );
    });
  }

  function updateCartLineQuantity(menuItemId: string, quantity: number) {
    setCheckoutError(null);
    setCartLines((currentLines) => {
      if (quantity <= 0) {
        return currentLines.filter((line) => line.menuItemId !== menuItemId);
      }

      return currentLines.map((line) =>
        line.menuItemId === menuItemId ? { ...line, quantity } : line,
      );
    });
  }

  async function handleCheckoutSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (cartLines.length === 0) {
      setCheckoutError("Add at least one item before checkout.");
      return;
    }

    if (
      checkoutForm.guestName.trim().length < 2 ||
      checkoutForm.guestPhone.trim().length < 6
    ) {
      setCheckoutError("Enter valid guest details to place the order.");
      return;
    }

    const payload: V0GuestOrderRequest = {
      branchCode: branchMenu.branch.code,
      guestName: checkoutForm.guestName.trim(),
      guestPhone: checkoutForm.guestPhone.trim(),
      guestEmail: checkoutForm.guestEmail.trim() || undefined,
      items: cartLines.map((line) => ({
        menuItemId: line.menuItemId,
        quantity: line.quantity,
      })),
    };

    setIsSubmitting(true);
    setCheckoutError(null);

    try {
      const response = await fetch(`${apiBaseUrl}/public/orders`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-dk-market": market,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorPayload = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(
          errorPayload?.error?.message ??
            "Unable to place your order right now.",
        );
      }

      const data = (await response.json()) as {
        data: {
          order: {
            orderNumber: string;
          };
        };
      };

      startTransition(() => {
        router.push(`/orders/${data.data.order.orderNumber}`);
      });
    } catch (error) {
      setCheckoutError(
        error instanceof Error ? error.message : "Unable to place your order.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[112rem] flex-col gap-4 px-4 py-4 sm:px-5 md:px-8 md:py-8 lg:px-12">
      <section className="home-shell grid gap-5 px-5 py-6 md:grid-cols-[1.05fr_0.95fr] md:px-8 md:py-8 lg:px-12 lg:py-10">
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-2.5">
            <Badge>{branchMenu.branch.code}</Badge>
            <Badge variant="secondary">{branchMenu.market.currency}</Badge>
            <Badge variant="outline">{branchMenu.market.taxMode}</Badge>
          </div>
          <div className="grid gap-3">
            <p className="editorial-label">Branch-selected ordering</p>
            <h1 className="text-4xl leading-[0.92] sm:text-5xl md:text-6xl">
              {branchMenu.branch.name}
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
              Browse by kitchen, mix items from multiple kitchens in one branch,
              and check out with
              {` ${formatPaymentProviderLabel(branchMenu.market.paymentProvider)} `}
              shown as the configured market payment provider.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
            <span>{branchMenu.branch.city}</span>
            <span>/</span>
            <span>{branchMenu.kitchens.length} kitchens active</span>
          </div>
        </div>
        <Card className="warm-panel px-4 py-4 sm:px-5 sm:py-5">
          <CardHeader className="gap-3 border-b border-b-border pb-4">
            <p className="editorial-label">Order rules</p>
            <CardTitle className="text-2xl">Guest checkout summary</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-0 px-0 py-0">
            {[
              ["Branch", branchMenu.branch.name],
              ["Currency", branchMenu.market.currency],
              ["Tax label", branchMenu.market.taxMode],
              [
                "Payment",
                formatPaymentProviderLabel(branchMenu.market.paymentProvider),
              ],
              ["Cart scope", "Single branch only"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="border-b border-b-border py-3 last:border-b-0"
              >
                <p className="editorial-label">{label}</p>
                <p className="text-base capitalize">{value}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="grid gap-4">
          <Card className="home-shell px-5 py-6 md:px-8 md:py-8">
            <CardHeader className="gap-4 px-0 pb-0">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="editorial-label">Kitchens</p>
                  <CardTitle className="text-3xl leading-[0.95] sm:text-4xl">
                    Choose a kitchen
                  </CardTitle>
                </div>
                <Button asChild variant="link">
                  <Link href="/">Change branch</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 px-0 pt-5">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {branchMenu.kitchens.length === 0 ? (
                  <p className="col-span-full border border-dashed border-border p-4 text-sm leading-7 text-muted-foreground">
                    No kitchens are active for this branch yet.
                  </p>
                ) : (
                  branchMenu.kitchens.map((kitchen) => {
                    const isActive = kitchen.id === activeKitchen?.id;

                    return (
                      <button
                        key={kitchen.id}
                        type="button"
                        onClick={() => setActiveKitchenId(kitchen.id)}
                        className={`border p-4 text-left transition-colors ${
                          isActive
                            ? "border-accent bg-surface-high"
                            : "border-border bg-card hover:bg-surface-high"
                        }`}
                      >
                        <p className="editorial-label">Kitchen</p>
                        <p className="mt-2 text-2xl leading-tight">
                          {kitchen.name}
                        </p>
                        <p className="mt-3 text-sm text-muted-foreground">
                          {kitchen.categories.length} categories
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          {activeKitchen ? (
            <Card className="home-shell px-5 py-6 md:px-8 md:py-8">
              <CardHeader className="gap-3 px-0 pb-0">
                <p className="editorial-label">Menu</p>
                <CardTitle className="text-3xl leading-[0.95] sm:text-4xl">
                  {activeKitchen.name}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-5 px-0 pt-5">
                {activeKitchen.categories.length === 0 ? (
                  <p className="border border-dashed border-border p-4 text-sm leading-7 text-muted-foreground">
                    This kitchen has no active categories right now.
                  </p>
                ) : (
                  activeKitchen.categories.map((category) => (
                    <section
                      key={category.id}
                      className="grid gap-3 border-t border-t-border pt-5"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="editorial-label">Category</p>
                          <h2 className="text-2xl leading-tight">
                            {category.name}
                          </h2>
                        </div>
                        <Badge variant="outline">
                          {category.menuItems.length} items
                        </Badge>
                      </div>

                      {category.menuItems.length === 0 ? (
                        <p className="border border-dashed border-border p-4 text-sm leading-7 text-muted-foreground">
                          No active items are available in this category.
                        </p>
                      ) : (
                        <div className="grid gap-3 lg:grid-cols-2">
                          {category.menuItems.map((item) => (
                            <Card key={item.id} className="px-4 py-4">
                              <CardHeader className="gap-3 px-0 pb-0">
                                <div className="flex items-start justify-between gap-4">
                                  <div className="grid gap-2">
                                    <CardTitle className="text-2xl leading-tight">
                                      {item.name}
                                    </CardTitle>
                                    {item.description ? (
                                      <p className="text-sm leading-7 text-muted-foreground">
                                        {item.description}
                                      </p>
                                    ) : null}
                                  </div>
                                  <Badge variant="secondary">
                                    {formatMoney(
                                      item.priceMinor,
                                      item.currency,
                                      locale,
                                    )}
                                  </Badge>
                                </div>
                              </CardHeader>
                              <CardContent className="flex items-center justify-between gap-4 px-0 pt-4">
                                <div className="text-sm text-muted-foreground">
                                  {branchMenu.market.taxMode} shown at checkout
                                </div>
                                <Button
                                  type="button"
                                  onClick={() =>
                                    addToCart({
                                      menuItemId: item.id,
                                      name: item.name,
                                      kitchenName: activeKitchen.name,
                                      unitPriceMinor: item.priceMinor,
                                    })
                                  }
                                >
                                  Add item
                                </Button>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}
                    </section>
                  ))
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="grid gap-4 self-start xl:sticky xl:top-4">
          <Card className="home-shell px-5 py-6 md:px-6 md:py-6">
            <CardHeader className="gap-3 px-0 pb-0">
              <p className="editorial-label">Cart</p>
              <CardTitle className="text-3xl leading-[0.95]">
                Your order
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 px-0 pt-5">
              {cartLines.length === 0 ? (
                <p className="border border-dashed border-border p-4 text-sm leading-7 text-muted-foreground">
                  Your cart is empty. Add items from any kitchen in this branch.
                </p>
              ) : (
                <div className="grid gap-3">
                  {cartLines.map((line) => (
                    <div
                      key={line.menuItemId}
                      className="border border-border p-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-base font-medium">{line.name}</p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {line.kitchenName}
                          </p>
                        </div>
                        <p className="text-sm font-medium">
                          {formatMoney(
                            line.unitPriceMinor * line.quantity,
                            branchMenu.market.currency,
                            locale,
                          )}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center gap-2">
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="outline"
                          onClick={() =>
                            updateCartLineQuantity(
                              line.menuItemId,
                              line.quantity - 1,
                            )
                          }
                        >
                          -
                        </Button>
                        <span className="min-w-8 text-center text-sm font-medium">
                          {line.quantity}
                        </span>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="outline"
                          onClick={() =>
                            updateCartLineQuantity(
                              line.menuItemId,
                              line.quantity + 1,
                            )
                          }
                        >
                          +
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid gap-0 border-t border-t-border">
                <div className="flex items-center justify-between py-3 text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>
                    {formatMoney(
                      cartSummary.subtotalMinor,
                      branchMenu.market.currency,
                      locale,
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-t-border py-3 text-sm">
                  <span className="text-muted-foreground">
                    {branchMenu.market.taxMode}
                  </span>
                  <span>
                    {formatMoney(
                      cartSummary.taxMinor,
                      branchMenu.market.currency,
                      locale,
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-t-border py-3 text-base font-medium">
                  <span>Total</span>
                  <span>
                    {formatMoney(
                      cartSummary.totalMinor,
                      branchMenu.market.currency,
                      locale,
                    )}
                  </span>
                </div>
              </div>

              <div className="border border-border p-4">
                <p className="editorial-label mb-2">Kitchens involved</p>
                <div className="flex flex-wrap gap-2">
                  {cartSummary.kitchensInvolved.length > 0 ? (
                    cartSummary.kitchensInvolved.map((kitchenName) => (
                      <Badge key={kitchenName} variant="outline">
                        {kitchenName}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      No kitchens yet
                    </span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="home-shell px-5 py-6 md:px-6 md:py-6">
            <CardHeader className="gap-3 px-0 pb-0">
              <p className="editorial-label">Mock checkout</p>
              <CardTitle className="text-3xl leading-[0.95]">
                Guest details
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0 pt-5">
              <form className="grid gap-4" onSubmit={handleCheckoutSubmit}>
                <label className="grid gap-2 text-sm">
                  <span className="editorial-label">Full name</span>
                  <input
                    value={checkoutForm.guestName}
                    onChange={(event) =>
                      setCheckoutForm((current) => ({
                        ...current,
                        guestName: event.target.value,
                      }))
                    }
                    className="h-12 border border-input bg-card px-4 outline-none"
                    placeholder="Guest name"
                  />
                </label>
                <label className="grid gap-2 text-sm">
                  <span className="editorial-label">Phone</span>
                  <input
                    value={checkoutForm.guestPhone}
                    onChange={(event) =>
                      setCheckoutForm((current) => ({
                        ...current,
                        guestPhone: event.target.value,
                      }))
                    }
                    className="h-12 border border-input bg-card px-4 outline-none"
                    placeholder="Phone number"
                  />
                </label>
                <label className="grid gap-2 text-sm">
                  <span className="editorial-label">Email optional</span>
                  <input
                    type="email"
                    value={checkoutForm.guestEmail}
                    onChange={(event) =>
                      setCheckoutForm((current) => ({
                        ...current,
                        guestEmail: event.target.value,
                      }))
                    }
                    className="h-12 border border-input bg-card px-4 outline-none"
                    placeholder="guest@example.com"
                  />
                </label>

                <div className="border border-border p-4 text-sm leading-7 text-muted-foreground">
                  Mock payment success will place the order using
                  <span className="mx-1 font-medium text-foreground">
                    {formatPaymentProviderLabel(
                      branchMenu.market.paymentProvider,
                    )}
                  </span>
                  as the displayed market payment provider.
                </div>

                {checkoutError ? (
                  <p className="border border-destructive p-4 text-sm text-destructive">
                    {checkoutError}
                  </p>
                ) : null}

                <Button
                  type="submit"
                  disabled={isSubmitting || cartLines.length === 0}
                >
                  {isSubmitting ? "Placing order" : "Place mock order"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}
