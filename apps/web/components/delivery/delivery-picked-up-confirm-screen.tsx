"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Loader2, Navigation } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeliveryOrder } from "@/hooks/delivery/use-delivery-order";
import { useMarkDeliveryPickedUp } from "@/hooks/delivery/use-delivery-actions";

type Props = { orderId: string };

function formatRef(value: string) {
  return value.startsWith("#") ? value : `#${value}`;
}

export function DeliveryPickedUpConfirmScreen({ orderId }: Props) {
  const router = useRouter();
  const query = useDeliveryOrder(orderId);
  const mutation = useMarkDeliveryPickedUp();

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
  const dropAddress =
    [order.drop.line1, order.drop.line2, order.drop.city, order.drop.postalCode]
      .filter((p): p is string => Boolean(p && p.trim().length > 0))
      .join(", ") || "Drop location";
  const dropRouteUrl =
    order.drop.latitude != null && order.drop.longitude != null
      ? `https://www.google.com/maps/dir/?api=1&destination=${order.drop.latitude},${order.drop.longitude}`
      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dropAddress)}`;

  const alreadyPickedUp =
    order.assignmentStatus === "picked_up" ||
    order.assignmentStatus === "en_route" ||
    order.assignmentStatus === "delivered";

  async function handleConfirm() {
    if (alreadyPickedUp) {
      router.push(`/delivery/orders/${orderId}`);
      return;
    }
    try {
      await mutation.mutateAsync({ orderId });
    } catch {
      // surface via error state below
    }
  }

  const succeeded = alreadyPickedUp || mutation.isSuccess;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 md:px-8">
      <Link
        href={`/delivery/orders/${orderId}`}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" /> Back
      </Link>

      <Card className="border-border">
        <CardContent className="space-y-5 p-6 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-success/15 text-success">
            <CheckCircle2 className="size-8" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold tracking-tight">
              {succeeded ? "Order Picked Up" : "Confirm Pickup"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {succeeded
                ? "Head to the drop location now"
                : "Make sure you have all items before confirming"}
            </p>
            <p className="pt-1 text-sm font-bold text-foreground">{ref}</p>
          </div>

          <div className="space-y-1 rounded-xl border border-border bg-surface-warm p-4 text-left">
            <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
              Drop location
            </p>
            <p className="text-base font-semibold text-foreground">
              {order.drop.line1 ?? "—"}
            </p>
            <p className="text-sm text-muted-foreground">{dropAddress}</p>
          </div>

          {mutation.isError ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs font-medium text-destructive">
              Couldn&apos;t mark as picked up. Try again.
            </p>
          ) : null}

          {succeeded ? (
            <Button asChild className="w-full text-primary-foreground" size="lg">
              <a href={dropRouteUrl} target="_blank" rel="noreferrer">
                <Navigation className="size-4" />
                Open in Maps
              </a>
            </Button>
          ) : (
            <Button
              className="w-full"
              size="lg"
              onClick={handleConfirm}
              disabled={mutation.isPending}
            >
              {mutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              Picked Up — Confirm
            </Button>
          )}

          <Link
            href={`/delivery/orders/${orderId}`}
            className="block text-sm font-semibold text-primary hover:underline"
          >
            ← Back to Order Detail
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
