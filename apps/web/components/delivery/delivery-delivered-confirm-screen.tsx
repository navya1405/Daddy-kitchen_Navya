"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeliveryOrder } from "@/hooks/delivery/use-delivery-order";
import {
  useCollectDeliveryPayment,
  useMarkDeliveryDelivered,
} from "@/hooks/delivery/use-delivery-actions";
import { formatMoney } from "@/lib/money";

type Props = { orderId: string };

function formatRef(value: string) {
  return value.startsWith("#") ? value : `#${value}`;
}

export function DeliveryDeliveredConfirmScreen({ orderId }: Props) {
  const router = useRouter();
  const query = useDeliveryOrder(orderId);
  const mutation = useMarkDeliveryDelivered();
  const collectMutation = useCollectDeliveryPayment();

  if (query.isLoading || !query.data) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6 md:px-8">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const order = query.data;
  const ref = formatRef(order.displayReference);
  const amountToCollect = order.paymentSummary.balanceDueMinor;
  const needsCodCollection = order.paymentMethod === "cod" && amountToCollect > 0;
  const dropAddress =
    [order.drop.line1, order.drop.line2, order.drop.city, order.drop.postalCode]
      .filter((p): p is string => Boolean(p && p.trim().length > 0))
      .join(", ") || "Drop location";

  async function handleConfirm() {
    if (needsCodCollection) return;
    try {
      await mutation.mutateAsync({ orderId });
      router.push("/delivery");
    } catch {
      // shown below
    }
  }

  async function handleCollectPayment() {
    try {
      await collectMutation.mutateAsync({ orderId });
    } catch {
      // shown below
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 md:px-8">
      <Link
        href={`/delivery/orders/${orderId}`}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" /> Back
      </Link>

      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Confirm Delivery</h1>
        <p className="text-sm text-muted-foreground">
          Please confirm before finalising
        </p>
      </header>

      <Card className="border-border">
        <CardContent className="space-y-3 p-4 text-sm">
          <Row label="Order" value={ref} />
          <Row label="Customer" value={order.drop.recipientName} />
          <Row label="Delivering to" value={dropAddress} />
          <Row
            label={order.paymentMethod === "cod" ? "Collect COD" : "To collect"}
            value={
              amountToCollect > 0
                ? formatMoney(amountToCollect, order.currencyCode, "en-GB")
                : "Nothing due"
            }
          />
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardContent className="space-y-4 p-5">
          <p className="text-base font-semibold text-foreground">
            Confirm delivery to this address?
          </p>
          {mutation.isError ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs font-medium text-destructive">
              {needsCodCollection
                ? "Confirm COD collection before marking delivered."
                : "Couldn't mark as delivered. Try again."}
            </p>
          ) : null}
          {collectMutation.isError ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs font-medium text-destructive">
              Couldn&apos;t confirm money collected. Try again.
            </p>
          ) : null}
          {needsCodCollection ? (
            <Button
              className="w-full"
              size="lg"
              variant="secondary"
              onClick={handleCollectPayment}
              disabled={collectMutation.isPending || mutation.isPending}
            >
              {collectMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              Confirm Money Collected
            </Button>
          ) : null}
          <Button
            className="w-full"
            size="lg"
            onClick={handleConfirm}
            disabled={
              mutation.isPending || collectMutation.isPending || needsCodCollection
            }
          >
            {mutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <CheckCircle2 className="size-4" />
            )}
            Yes, Delivered
          </Button>
          <Button
            asChild
            variant="outline"
            className="w-full"
            size="lg"
            disabled={mutation.isPending}
          >
            <Link href={`/delivery/orders/${orderId}`}>Go Back</Link>
          </Button>
          <p className="text-center text-xs font-medium text-success">
            Customer will be notified automatically
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="max-w-[60%] text-right font-semibold text-foreground">
        {value}
      </span>
    </div>
  );
}
