"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  const [collectConfirmOpen, setCollectConfirmOpen] = useState(false);
  const [confirmedCashMinor, setConfirmedCashMinor] = useState<number | null>(
    null,
  );

  if (query.isLoading || !query.data) {
    return (
      <div className="space-y-4 px-4 py-5">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const order = query.data;
  const ref = formatRef(order.displayReference);
  const amountToCollect = order.paymentSummary.balanceDueMinor;
  const collectedCashMinor =
    confirmedCashMinor ??
    (order.paymentMethod === "cod" &&
    amountToCollect === 0 &&
    order.paymentSummary.paidMinor > 0
      ? order.paymentSummary.paidMinor
      : null);
  const needsCodCollection =
    order.paymentMethod === "cod" && amountToCollect > 0 && !collectedCashMinor;
  const amountToCollectLabel = formatMoney(
    amountToCollect,
    order.currencyCode,
    "en-GB",
  );
  const collectedAmountLabel = formatMoney(
    collectedCashMinor ?? amountToCollect,
    order.currencyCode,
    "en-GB",
  );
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
      setConfirmedCashMinor(amountToCollect);
      setCollectConfirmOpen(false);
    } catch {
      // shown below
    }
  }

  const busy = mutation.isPending || collectMutation.isPending;

  return (
    <div className="space-y-4 px-4 pb-28 pt-5">
      <Link
        href={`/delivery/orders/${orderId}`}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" /> Back
      </Link>

      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight">Mark as delivered</h1>
        <p className="text-sm text-muted-foreground">
          Confirm you&apos;ve handed over {ref}.
        </p>
      </header>

      <Card className="border-border">
        <CardContent className="space-y-3 p-4 text-sm">
          <Row label="Customer" value={order.drop.recipientName} />
          <Row label="Address" value={dropAddress} />
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardContent className="space-y-2 p-4">
          <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
            Items handed over
          </p>
          <ul className="space-y-1.5">
            {order.items.map((item) => (
              <li
                key={item.id}
                className="flex items-baseline gap-2 text-sm text-foreground"
              >
                <span className="font-semibold text-primary">
                  {item.quantity}×
                </span>
                <span>{item.name}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {needsCodCollection ? (
        <Card className="border-warning/40 bg-warning/10">
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">
                Collect cash
              </span>
              <span className="text-lg font-bold text-foreground">
                {amountToCollectLabel}
              </span>
            </div>
            {collectMutation.isError ? (
              <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs font-medium text-destructive">
                Couldn&apos;t confirm collection. Try again.
              </p>
            ) : null}
            <Button
              className="h-12 w-full"
              size="lg"
              variant="secondary"
              onClick={() => setCollectConfirmOpen(true)}
              disabled={busy || collectMutation.isSuccess}
            >
              {collectMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              {collectMutation.isSuccess
                ? "Cash collected"
                : "Confirm cash collected"}
            </Button>
            <p className="text-xs font-medium text-muted-foreground">
              Confirm only after collecting {amountToCollectLabel} in cash from the
              customer.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {!needsCodCollection && collectedCashMinor ? (
        <Card className="border-success/40 bg-success/10">
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success text-primary-foreground">
                <CheckCircle2 className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Cash collected
                </p>
                <p className="text-xs text-muted-foreground">
                  You can now mark this order as delivered.
                </p>
              </div>
            </div>
            <span className="text-lg font-bold text-foreground">
              {collectedAmountLabel}
            </span>
          </CardContent>
        </Card>
      ) : null}

      {mutation.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs font-medium text-destructive">
          {needsCodCollection
            ? "Confirm cash collection first."
            : "Couldn't mark as delivered. Try again."}
        </p>
      ) : null}

      <div
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card px-4 py-3"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}
      >
        <div className="mx-auto w-full max-w-md space-y-2">
          <Button
            className="h-12 w-full text-base"
            size="lg"
            onClick={handleConfirm}
            disabled={busy || (needsCodCollection && !collectMutation.isSuccess)}
          >
            {mutation.isPending ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <CheckCircle2 className="size-5" />
            )}
            Mark as delivered
          </Button>
          <p className="text-center text-xs font-medium text-muted-foreground">
            The customer is notified automatically.
          </p>
        </div>
      </div>

      <Dialog open={collectConfirmOpen} onOpenChange={setCollectConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm cash collected?</DialogTitle>
            <DialogDescription>
              Please confirm you collected {amountToCollectLabel} in cash from the
              customer before marking this order as delivered.
            </DialogDescription>
          </DialogHeader>
          {collectMutation.isError ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs font-medium text-destructive">
              Couldn&apos;t confirm collection. Try again.
            </p>
          ) : null}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              className="h-12 w-full text-base sm:flex-1"
              onClick={() => setCollectConfirmOpen(false)}
              disabled={collectMutation.isPending}
            >
              Not yet
            </Button>
            <Button
              className="h-12 w-full text-base sm:flex-1"
              onClick={handleCollectPayment}
              disabled={collectMutation.isPending}
            >
              {collectMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              Yes, collected
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
