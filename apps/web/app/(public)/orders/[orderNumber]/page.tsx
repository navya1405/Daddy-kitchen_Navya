import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchOrderDetails } from "@/lib/public-api";
import { formatMoney } from "@/lib/money";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type OrderConfirmationPageProps = {
  params: Promise<{
    orderNumber: string;
  }>;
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

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[96rem] flex-col gap-4 px-4 py-4 sm:px-5 md:px-8 md:py-8 lg:px-12">
      <section className="home-shell grid gap-5 px-5 py-6 md:grid-cols-[1.05fr_0.95fr] md:px-8 md:py-8 lg:px-12 lg:py-10">
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-2.5">
            <Badge>Order confirmed</Badge>
            <Badge variant="secondary">{orderDetails.order.currency}</Badge>
            <Badge variant="outline">{orderDetails.order.status}</Badge>
          </div>
          <div className="grid gap-3">
            <p className="editorial-label">Confirmation</p>
            <h1 className="text-4xl leading-[0.92] sm:text-5xl md:text-6xl">
              {orderDetails.order.orderNumber}
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
              Your guest order has been created for {orderDetails.branch.name}.
              It is ready for admin and KDS routing by kitchen.
            </p>
          </div>
        </div>
        <Card className="warm-panel px-4 py-4 sm:px-5 sm:py-5">
          <CardHeader className="gap-3 border-b border-b-border pb-4">
            <p className="editorial-label">Order snapshot</p>
            <CardTitle className="text-2xl">Placed successfully</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-0 px-0 py-0">
            {[
              ["Branch", orderDetails.branch.name],
              ["City", orderDetails.branch.city],
              ["Guest", orderDetails.order.guestName],
              ["Payment", orderDetails.order.paymentProvider],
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

      <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="home-shell px-5 py-6 md:px-8 md:py-8">
          <CardHeader className="gap-3 px-0 pb-0">
            <p className="editorial-label">Items</p>
            <CardTitle className="text-3xl leading-[0.95] sm:text-4xl">
              Order summary
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 px-0 pt-5">
            {orderDetails.items.map((item) => (
              <div key={item.id} className="border border-border p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-base font-medium">{item.menuItemName}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.kitchen.name} / Qty {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-medium">
                    {formatMoney(
                      item.lineTotalMinor,
                      orderDetails.order.currency,
                      runtime.market.locale,
                    )}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="home-shell px-5 py-6 md:px-6 md:py-6">
          <CardHeader className="gap-3 px-0 pb-0">
            <p className="editorial-label">Totals</p>
            <CardTitle className="text-3xl leading-[0.95]">
              Receipt details
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 px-0 pt-5">
            <div className="flex flex-wrap gap-2">
              {orderDetails.kitchensInvolved.map((kitchen) => (
                <Badge key={kitchen.id} variant="outline">
                  {kitchen.name}
                </Badge>
              ))}
            </div>

            <div className="grid gap-0 border-t border-t-border">
              <div className="flex items-center justify-between py-3 text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>
                  {formatMoney(
                    orderDetails.order.subtotalMinor,
                    orderDetails.order.currency,
                    runtime.market.locale,
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-t-border py-3 text-sm">
                <span className="text-muted-foreground">
                  {orderDetails.order.taxLabel}
                </span>
                <span>
                  {formatMoney(
                    orderDetails.order.taxMinor,
                    orderDetails.order.currency,
                    runtime.market.locale,
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-t-border py-3 text-base font-medium">
                <span>Total</span>
                <span>
                  {formatMoney(
                    orderDetails.order.totalMinor,
                    orderDetails.order.currency,
                    runtime.market.locale,
                  )}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href={`/branches/${orderDetails.branch.code}`}>
                  Order again
                </Link>
              </Button>
              <Button asChild variant="link">
                <Link href="/">Choose another branch</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
