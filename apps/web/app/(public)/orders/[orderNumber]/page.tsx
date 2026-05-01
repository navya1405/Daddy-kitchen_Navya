import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Check,
  ChefHat,
  Clock,
  PartyPopper,
  UtensilsCrossed,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/money";
import { fetchOrderDetails } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type OrderConfirmationPageProps = {
  params: Promise<{
    orderNumber: string;
  }>;
};

const STATUS_STEPS = ["placed", "preparing", "ready", "completed"] as const;

const STATUS_CONFIG = {
  placed: {
    label: "Order Placed",
    color: "text-primary-700",
    bg: "bg-primary-100",
  },
  preparing: {
    label: "Preparing",
    color: "text-amber-700",
    bg: "bg-amber-100",
  },
  ready: { label: "Ready", color: "text-green-700", bg: "bg-green-100" },
  completed: {
    label: "Completed",
    color: "text-slate-700",
    bg: "bg-slate-100",
  },
};

const STEP_ICONS = {
  placed: Clock,
  preparing: ChefHat,
  ready: UtensilsCrossed,
  completed: Check,
};

export default async function OrderConfirmationPage({
  params,
}: OrderConfirmationPageProps) {
  const { orderNumber } = await params;
  const runtime = await getRequestRuntimeConfig();
  const orderDetails = await fetchOrderDetails(runtime, orderNumber);

  if (!orderDetails) {
    notFound();
  }

  const { order, outlet, items } = orderDetails;
  const locale = runtime.market.locale;
  const statusConfig = STATUS_CONFIG[order.status];
  const currentStepIndex = STATUS_STEPS.indexOf(order.status);

  const fmt = (minor: number) => formatMoney(minor, order.currency, locale);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      {/* ── Order Confirmation Header ── */}
      <div className="mb-8">
        {order.status === "placed" && (
          <div className="mb-3 flex items-center gap-2 text-2xl font-semibold">
            <PartyPopper className="size-7 text-primary-500" />
            <span>Order Confirmed!</span>
          </div>
        )}

        <p className="text-muted-foreground">Hi, {order.guestName}!</p>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            #{order.orderNumber}
          </h1>
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${statusConfig.bg} ${statusConfig.color}`}
          >
            {statusConfig.label}
          </span>
        </div>

        <p className="mt-1 text-sm text-muted-foreground">
          {outlet.name}, {outlet.city}
        </p>
      </div>

      {/* ── Status Timeline ── */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">Order Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start justify-between">
            {STATUS_STEPS.map((step, index) => {
              const Icon = STEP_ICONS[step];
              const isActive = index <= currentStepIndex;
              const isCurrent = index === currentStepIndex;

              return (
                <div key={step} className="flex flex-1 flex-col items-center">
                  <div className="relative flex w-full items-center">
                    {index > 0 && (
                      <div
                        className={`absolute left-0 right-1/2 top-1/2 h-0.5 -translate-y-1/2 ${
                          index <= currentStepIndex
                            ? "bg-primary-500"
                            : "bg-muted"
                        }`}
                      />
                    )}
                    {index < STATUS_STEPS.length - 1 && (
                      <div
                        className={`absolute left-1/2 right-0 top-1/2 h-0.5 -translate-y-1/2 ${
                          index < currentStepIndex
                            ? "bg-primary-500"
                            : "bg-muted"
                        }`}
                      />
                    )}
                    <div
                      className={`relative z-10 mx-auto flex size-10 items-center justify-center rounded-full border-2 ${
                        isCurrent
                          ? "border-primary-500 bg-primary-500 text-white"
                          : isActive
                            ? "border-primary-500 bg-primary-50 text-primary-600"
                            : "border-muted bg-background text-muted-foreground"
                      }`}
                    >
                      <Icon className="size-4" />
                    </div>
                  </div>
                  <span
                    className={`mt-2 text-center text-xs font-medium ${
                      isActive ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {STATUS_CONFIG[step].label}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-[1fr_auto]">
        {/* ── Order Items ── */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Your Order</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="font-medium">{item.menuItemName}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.kitchen.name} &middot; Qty {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-medium">
                    {fmt(item.lineTotalMinor)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── Order Summary ── */}
        <Card className="h-fit md:w-64">
          <CardHeader>
            <CardTitle className="text-lg">Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd>{fmt(order.subtotalMinor)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{order.taxLabel}</dt>
                <dd>{fmt(order.taxMinor)}</dd>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-semibold">
                <dt>Total</dt>
                <dd>{fmt(order.totalMinor)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      {/* ── Actions ── */}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button asChild>
          <Link href={`/outlets/${outlet.code}`}>Back to Menu</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Track Another Order</Link>
        </Button>
      </div>
    </div>
  );
}
