import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatMoney } from "@/lib/money";
import { fetchOrderDetails } from "@/lib/public-api";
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
      <section className="home-shell grid gap-5 px-5 py-6 md:grid-cols-[1.08fr_0.92fr] md:px-8 md:py-8 lg:px-12 lg:py-10">
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-2.5">
            <Badge>{orderDetails.order.orderNumber}</Badge>
            <Badge variant="secondary">{orderDetails.order.currency}</Badge>
            <Badge variant="outline">{orderDetails.order.status}</Badge>
          </div>
          <div className="grid gap-3">
            <p className="editorial-label">Order shell</p>
            <h1 className="text-4xl leading-[0.92] sm:text-5xl md:text-6xl">
              Public order status placeholder
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
              This route keeps real order data wired in, but strips the UI down
              to a shell so confirmation, tracking, and support screens can be
              designed from scratch.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href={`/branches/${orderDetails.branch.code}`}>
                Back to branch shell
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/">Open public home</Link>
            </Button>
          </div>
        </div>

        <Card className="warm-panel px-4 py-4 sm:px-5 sm:py-5">
          <CardHeader className="gap-3 border-b border-b-border pb-4">
            <p className="editorial-label">Live order data</p>
            <CardTitle className="text-2xl">Current snapshot</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-0 px-0 py-0">
            {[
              ["Branch", orderDetails.branch.name],
              ["Guest", orderDetails.order.guestName],
              ["Items", String(orderDetails.items.length)],
              [
                "Total",
                formatMoney(
                  orderDetails.order.totalMinor,
                  orderDetails.order.currency,
                  runtime.market.locale,
                ),
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="border-b border-b-border py-3 last:border-b-0"
              >
                <p className="editorial-label">{label}</p>
                <p className="text-base">{value}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="home-shell px-5 py-6 md:px-8 md:py-8">
          <CardHeader className="gap-3 px-0 pb-0">
            <p className="editorial-label">Included items</p>
            <CardTitle className="text-3xl leading-[0.95] sm:text-4xl">
              Keep the receipt data visible
            </CardTitle>
            <CardDescription>
              Real order items remain available so the next confirmation and
              tracking screens can work against existing API data.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 px-0 pt-5">
            {orderDetails.items.map((item) => (
              <div
                key={item.id}
                className="border border-border bg-card px-4 py-4"
              >
                <p className="text-base font-medium">{item.menuItemName}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {item.kitchen.name} / Qty {item.quantity}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="home-shell px-5 py-6 md:px-8 md:py-8">
          <CardHeader className="gap-3 px-0 pb-0">
            <p className="editorial-label">Suggested screen slots</p>
            <CardTitle className="text-3xl leading-[0.95] sm:text-4xl">
              Rebuild the order journey here
            </CardTitle>
            <CardDescription>
              The route is intentionally small now, but it already exposes
              enough data to support confirmation and status UI work.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 px-0 pt-5">
            {[
              {
                title: "Status timeline",
                description:
                  "Placeholder for progress steps, kitchen updates, and readiness states.",
              },
              {
                title: "Receipt details",
                description:
                  "Reserved area for totals, taxes, and payment summary components.",
              },
              {
                title: "Support actions",
                description:
                  "Future spot for reorder, contact, issue reporting, or branch help actions.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="border border-border bg-card px-4 py-4"
              >
                <p className="editorial-label">Placeholder</p>
                <p className="mt-2 text-lg font-medium">{item.title}</p>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  {item.description}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
