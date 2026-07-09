"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, Loader2 } from "lucide-react";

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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeliveryOrder } from "@/hooks/delivery/use-delivery-order";
import {
  useMarkDeliveryPickedUp,
  useUpdateDeliveryEta,
} from "@/hooks/delivery/use-delivery-actions";
import { cn } from "@/lib/utils";

type Props = { orderId: string };

const ETA_PRESETS = [15, 20, 30, 45];

function formatRef(value: string) {
  return value.startsWith("#") ? value : `#${value}`;
}

export function DeliveryPickedUpConfirmScreen({ orderId }: Props) {
  const router = useRouter();
  const query = useDeliveryOrder(orderId);
  const pickupMutation = useMarkDeliveryPickedUp();
  const etaMutation = useUpdateDeliveryEta();

  const [eta, setEta] = useState<string>("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const existingEta = query.data?.assignment?.estimatedDeliveryMinutes ?? null;
  useEffect(() => {
    setEta(existingEta ? String(existingEta) : "30");
  }, [existingEta]);

  if (query.isLoading || !query.data) {
    return (
      <div className="space-y-4 px-4 py-5">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  const order = query.data;
  const ref = formatRef(order.displayReference);
  const alreadyPickedUp =
    order.assignmentStatus === "picked_up" ||
    order.assignmentStatus === "en_route" ||
    order.assignmentStatus === "delivered";

  const etaMinutes = Number(eta);
  const etaValid = Number.isFinite(etaMinutes) && etaMinutes >= 1;
  const isSubmitting = pickupMutation.isPending || etaMutation.isPending;

  async function handleConfirm() {
    try {
      await etaMutation.mutateAsync({
        orderId,
        body: { estimatedDeliveryMinutes: etaMinutes },
      });
      await pickupMutation.mutateAsync({ orderId });
      setConfirmOpen(false);
      router.push(`/delivery/orders/${orderId}`);
    } catch {
      // surfaced below
    }
  }

  if (alreadyPickedUp) {
    return (
      <div className="space-y-4 px-4 py-5">
        <BackLink orderId={orderId} />
        <Card className="border-border">
          <CardContent className="space-y-4 p-6 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success/15 text-success">
              <CheckCircle2 className="size-7" />
            </div>
            <div className="space-y-1">
              <h1 className="text-lg font-bold tracking-tight">
                Already picked up
              </h1>
              <p className="text-sm text-muted-foreground">
                You&apos;re on the way with {ref}.
              </p>
            </div>
            <Button asChild size="lg" className="h-12 w-full">
              <Link href={`/delivery/orders/${orderId}`}>Back to order</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 px-4 py-5">
      <BackLink orderId={orderId} />

      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight">Confirm pickup</h1>
        <p className="text-sm text-muted-foreground">
          Check you have everything for {ref}, then set the customer&apos;s ETA.
        </p>
      </header>

      <Card className="border-border">
        <CardContent className="space-y-3 p-4">
          <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
            Items to collect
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

      <Card className="border-border">
        <CardContent className="space-y-3 p-4">
          <div className="flex items-center gap-2">
            <Clock className="size-4 text-primary" />
            <p className="text-sm font-semibold text-foreground">
              How long until the customer gets it?
            </p>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {ETA_PRESETS.map((preset) => {
              const active = eta === String(preset);
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setEta(String(preset))}
                  className={cn(
                    "h-11 rounded-xl border text-sm font-semibold transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground active:bg-muted",
                  )}
                >
                  {preset}m
                </button>
              );
            })}
          </div>
          <div className="space-y-1">
            <Input
              type="number"
              min={1}
              max={24 * 60}
              inputMode="numeric"
              placeholder="Custom minutes"
              value={eta}
              onChange={(event) => setEta(event.target.value)}
              className="h-11"
            />
            <p className="text-xs text-muted-foreground">
              The customer sees this time and gets notified.
            </p>
          </div>
        </CardContent>
      </Card>

      <div
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card px-4 py-3"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}
      >
        <div className="mx-auto w-full max-w-md">
          <Button
            size="lg"
            className="h-12 w-full text-base"
            disabled={!etaValid}
            onClick={() => setConfirmOpen(true)}
          >
            <CheckCircle2 className="size-5" />
            Confirm pickup
          </Button>
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm pickup?</DialogTitle>
            <DialogDescription>
              The customer will be told their order arrives in about{" "}
              <span className="font-semibold text-foreground">
                {etaValid ? etaMinutes : 0} min
              </span>{" "}
              and that it&apos;s on the way.
            </DialogDescription>
          </DialogHeader>
          {pickupMutation.isError || etaMutation.isError ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs font-medium text-destructive">
              Something went wrong. Please try again.
            </p>
          ) : null}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              className="h-12 w-full text-base sm:flex-1"
              onClick={() => setConfirmOpen(false)}
              disabled={isSubmitting}
            >
              Not yet
            </Button>
            <Button
              className="h-12 w-full text-base sm:flex-1"
              onClick={handleConfirm}
              disabled={isSubmitting || !etaValid}
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              Yes, confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BackLink({ orderId }: { orderId: string }) {
  return (
    <Link
      href={`/delivery/orders/${orderId}`}
      className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
    >
      <ArrowLeft className="size-4" /> Back
    </Link>
  );
}
