"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";

import { useCart } from "@/components/public/cart-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type CheckoutFormProps = {
  branchCode: string;
  branchName: string;
  locale: string;
  apiBaseUrl: string;
  market: string;
};

export function CheckoutForm({
  branchCode,
  branchName,
  locale,
  apiBaseUrl,
  market,
}: CheckoutFormProps) {
  const router = useRouter();
  const { items, branchCode: cartBranch, clearCart } = useCart();

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!items.length || cartBranch !== branchCode) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
        <p className="text-lg text-muted-foreground">Your cart is empty</p>
        <Button asChild className="rounded-full bg-[#ff6600] hover:bg-[#e65c00]">
          <Link href={`/branches/${branchCode}`}>
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to Menu
          </Link>
        </Button>
      </div>
    );
  }

  const currency = items[0]!.currency;
  const subtotalMinor = items.reduce(
    (sum, i) => sum + i.priceMinor * i.quantity,
    0,
  );
  const taxRate = market === "UK" ? 0.2 : 0.05;
  const taxLabel = market === "UK" ? "VAT (20%)" : "GST (5%)";
  const taxMinor = Math.round(subtotalMinor * taxRate);
  const totalMinor = subtotalMinor + taxMinor;

  const inputClassName =
    "h-12 w-full rounded-xl border border-input bg-white px-4 text-sm outline-none focus:border-[#ff6600] focus:ring-1 focus:ring-[#ff6600]/20";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (guestName.trim().length < 2) {
      setError("Name must be at least 2 characters");
      return;
    }
    if (guestPhone.trim().length < 6) {
      setError("Phone must be at least 6 characters");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch(`${apiBaseUrl}/public/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dk-market": market,
        },
        body: JSON.stringify({
          branchCode,
          guestName: guestName.trim(),
          guestPhone: guestPhone.trim(),
          guestEmail: guestEmail.trim() || undefined,
          items: items.map((i) => ({
            menuItemId: i.menuItemId,
            quantity: i.quantity,
          })),
        }),
      });

      if (res.status !== 201) {
        const body = await res.json().catch(() => null);
        throw new Error(
          body?.message ?? `Order failed (${res.status})`,
        );
      }

      const body = await res.json();
      const orderNumber = body.data.order.orderNumber;

      clearCart();
      router.push(`/orders/${orderNumber}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-8 lg:grid-cols-[1fr_380px]"
    >
      {/* Left column — Guest Info */}
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Guest Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="guestName" className="mb-1.5 block text-sm font-medium">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              id="guestName"
              type="text"
              required
              minLength={2}
              placeholder="Your name"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className={inputClassName}
            />
          </div>

          <div>
            <label htmlFor="guestPhone" className="mb-1.5 block text-sm font-medium">
              Phone <span className="text-red-500">*</span>
            </label>
            <input
              id="guestPhone"
              type="tel"
              required
              minLength={6}
              placeholder="Phone number"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              className={inputClassName}
            />
          </div>

          <div>
            <label htmlFor="guestEmail" className="mb-1.5 block text-sm font-medium">
              Email
            </label>
            <input
              id="guestEmail"
              type="email"
              placeholder="Email (optional)"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              className={inputClassName}
            />
          </div>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#ff6600] hover:bg-[#e65c00]"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Placing Order…
              </>
            ) : (
              "Place Order"
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Right column — Order Summary */}
      <Card className="h-fit rounded-2xl">
        <CardHeader>
          <CardTitle>Order Summary</CardTitle>
          <p className="text-sm text-muted-foreground">{branchName}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="divide-y">
            {items.map((item) => (
              <li
                key={item.menuItemId}
                className="flex items-center justify-between py-2 text-sm"
              >
                <div>
                  <span className="font-medium">{item.name}</span>
                  <span className="ml-2 text-muted-foreground">
                    {item.quantity} × {formatMoney(item.priceMinor, currency, locale)}
                  </span>
                </div>
                <span className="font-medium">
                  {formatMoney(item.priceMinor * item.quantity, currency, locale)}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatMoney(subtotalMinor, currency, locale)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{taxLabel}</span>
              <span>{formatMoney(taxMinor, currency, locale)}</span>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-semibold">
              <span>Total</span>
              <span>{formatMoney(totalMinor, currency, locale)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
