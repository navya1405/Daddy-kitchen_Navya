"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  CreditCard,
  MapPin,
  Navigation,
  Phone,
  Store,
  User,
} from "lucide-react";

import type { DeliveryDropDto, DeliveryPickupDto } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useUpdateDeliveryEta } from "@/hooks/delivery/use-delivery-actions";
import { useDeliveryOrder } from "@/hooks/delivery/use-delivery-order";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

import { deliveryStatusLabel, deliveryStatusTone } from "./delivery-status";

type DeliveryOrderDetailScreenProps = {
  orderId: string;
};

function formatRef(value: string) {
  return value.startsWith("#") ? value : `#${value}`;
}

function mapsUrl(args: {
  latitude: number | null;
  longitude: number | null;
  fallback: string | null;
}) {
  const { latitude, longitude, fallback } = args;
  if (latitude != null && longitude != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
  }
  if (fallback) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
      fallback,
    )}`;
  }
  return null;
}

function pickupAddressLine(pickup: DeliveryPickupDto): string {
  return pickup.address ?? pickup.outletName;
}

function dropAddressLines(drop: DeliveryDropDto): string {
  return [drop.line1, drop.line2, drop.city, drop.postalCode]
    .filter((part): part is string => Boolean(part && part.trim().length > 0))
    .join(", ");
}

function durationLabel(seconds: number | null) {
  if (seconds == null) return null;
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (minutes === 0) return `${remainder}s`;
  return `${minutes}m ${remainder}s`;
}

function paymentMethodLabel(method: string | null) {
  if (method === "cod") return "Cash on delivery";
  if (method === "online") return "Online";
  if (method === "pay_at_pickup") return "Pay at pickup";
  return "Payment";
}

export function DeliveryOrderDetailScreen({
  orderId,
}: DeliveryOrderDetailScreenProps) {
  const query = useDeliveryOrder(orderId);
  const etaMutation = useUpdateDeliveryEta();
  const [etaValue, setEtaValue] = useState("");

  useEffect(() => {
    setEtaValue(
      query.data?.assignment?.estimatedDeliveryMinutes?.toString() ?? "",
    );
  }, [query.data?.assignment?.estimatedDeliveryMinutes]);

  if (query.isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6 md:px-8">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6 md:px-8">
        <BackLink />
        <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm font-medium text-destructive">
          Couldn&apos;t load this order.
        </p>
      </div>
    );
  }

  const order = query.data;
  const ref = formatRef(order.displayReference);
  const tone = deliveryStatusTone(order.assignmentStatus);
  const pickupAddress = pickupAddressLine(order.pickup);
  const dropAddress = dropAddressLines(order.drop) || "Drop location";

  const pickupRouteUrl = mapsUrl({
    latitude: order.pickup.latitude,
    longitude: order.pickup.longitude,
    fallback: pickupAddress,
  });
  const dropRouteUrl = mapsUrl({
    latitude: order.drop.latitude,
    longitude: order.drop.longitude,
    fallback: dropAddress,
  });

  const isAtDrop =
    order.assignmentStatus === "picked_up" ||
    order.assignmentStatus === "en_route";
  const isComplete =
    order.assignmentStatus === "delivered" ||
    order.assignmentStatus === "cancelled" ||
    order.assignmentStatus === "failed";

  const amountToCollect = order.paymentSummary.balanceDueMinor;
  const paymentStatus =
    amountToCollect > 0
      ? `Collect ${formatMoney(amountToCollect, order.currencyCode, "en-GB")}`
      : `Paid ${formatMoney(order.paymentSummary.paidMinor, order.currencyCode, "en-GB")}`;
  const deliveryTime = durationLabel(
    order.assignment?.pickedUpAt && order.assignment?.deliveredAt
      ? Math.max(
          0,
          Math.floor(
            (new Date(order.assignment.deliveredAt).getTime() -
              new Date(order.assignment.pickedUpAt).getTime()) /
              1000,
          ),
        )
      : null,
  );

  async function handleEtaSave() {
    try {
      await etaMutation.mutateAsync({
        orderId,
        body: {
          estimatedDeliveryMinutes: etaValue ? Number(etaValue) : null,
        },
      });
    } catch {
      // surfaced below
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 md:px-8">
      <BackLink />

      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">{ref}</h1>
          <span
            className={cn(
              "rounded-full border px-2.5 py-1 text-[0.6875rem] font-semibold",
              tone,
            )}
          >
            {deliveryStatusLabel(order.assignmentStatus)}
          </span>
        </div>
      </header>

      <Card className="border-border">
        <CardContent className="space-y-4 p-4">
          <SectionTitle>Payment and timing</SectionTitle>
          <DetailRow
            icon={<CreditCard className="size-4" />}
            label={paymentMethodLabel(order.paymentMethod)}
            value={paymentStatus}
          />
          <DetailRow
            label="Order total"
            value={formatMoney(
              order.paymentSummary.totalMinor,
              order.currencyCode,
              "en-GB",
            )}
          />
          <DetailRow
            label="ETA"
            value={
              order.assignment?.estimatedDeliveryMinutes
                ? `${order.assignment.estimatedDeliveryMinutes} min`
                : "Not set"
            }
          />
          <DetailRow
            icon={<Clock3 className="size-4" />}
            label="Delivery time"
            value={deliveryTime ?? "Starts after pickup"}
          />
        </CardContent>
      </Card>

      {!isComplete ? (
        <Card className="border-border">
          <CardContent className="space-y-4 p-4">
            <SectionTitle>Customer ETA</SectionTitle>
            <div className="space-y-2">
              <Label htmlFor="delivery-eta">Estimated delivery minutes</Label>
              <Input
                id="delivery-eta"
                type="number"
                min={1}
                max={24 * 60}
                inputMode="numeric"
                placeholder="30"
                value={etaValue}
                onChange={(event) => setEtaValue(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Enter the minutes to show to the customer, for example 30 or 40.
              </p>
            </div>
            {etaMutation.isError ? (
              <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs font-medium text-destructive">
                Couldn&apos;t update ETA. Try again.
              </p>
            ) : null}
            <div className="grid gap-2 sm:grid-cols-2">
              <Button
                onClick={handleEtaSave}
                disabled={etaMutation.isPending}
                className="w-full"
              >
                Save ETA
              </Button>
              <Button
                variant="outline"
                onClick={() => setEtaValue("")}
                disabled={etaMutation.isPending || etaValue.length === 0}
                className="w-full"
              >
                Clear
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-border">
        <CardContent className="space-y-4 p-4">
          <SectionTitle>Pickup details</SectionTitle>
          <DetailRow
            icon={<Store className="size-4" />}
            label="Kitchen"
            value={order.pickup.outletName}
          />
          <DetailRow
            icon={<MapPin className="size-4" />}
            label="Address"
            value={pickupAddress}
          />
          {order.pickup.phone ? (
            <DetailRow
              icon={<Phone className="size-4" />}
              label="Contact"
              value={
                <a
                  className="text-primary underline-offset-2 hover:underline"
                  href={`tel:${order.pickup.phone}`}
                >
                  {order.pickup.phone}
                </a>
              }
            />
          ) : null}
          <DetailRow label="Order ID" value={ref} />
          <DetailRow
            label="Items"
            value={
              <span className="block text-right">
                {order.items.map((item) => (
                  <span key={item.id} className="block">
                    {item.quantity}× {item.name}
                  </span>
                ))}
              </span>
            }
          />
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardContent className="space-y-4 p-4">
          <SectionTitle>Drop details</SectionTitle>
          <DetailRow
            icon={<User className="size-4" />}
            label="Customer"
            value={order.drop.recipientName}
          />
          <DetailRow
            icon={<MapPin className="size-4" />}
            label="Address"
            value={dropAddress}
          />
          {order.drop.contactPhone ? (
            <DetailRow
              icon={<Phone className="size-4" />}
              label="Contact"
              value={
                <a
                  className="text-primary underline-offset-2 hover:underline"
                  href={`tel:${order.drop.contactPhone}`}
                >
                  {order.drop.contactPhone}
                </a>
              }
            />
          ) : null}
          {order.drop.instructions ? (
            <>
              <Separator />
              <p className="text-sm text-muted-foreground">
                <Badge variant="secondary" className="mr-2">
                  Instructions
                </Badge>
                {order.drop.instructions}
              </p>
            </>
          ) : null}
        </CardContent>
      </Card>

      <div className="space-y-3">
        {!isAtDrop && pickupRouteUrl ? (
          <Button asChild variant="outline" className="w-full" size="lg">
            <a href={pickupRouteUrl} target="_blank" rel="noreferrer">
              <Navigation className="size-4" />
              Open Route in Maps
            </a>
          </Button>
        ) : null}
        {isAtDrop && dropRouteUrl ? (
          <Button asChild variant="outline" className="w-full" size="lg">
            <a href={dropRouteUrl} target="_blank" rel="noreferrer">
              <Navigation className="size-4" />
              Open Drop Route in Maps
            </a>
          </Button>
        ) : null}

        {!isAtDrop && !isComplete ? (
          <Button asChild className="w-full text-primary-foreground" size="lg">
            <Link href={`/delivery/orders/${order.id}/picked-up`}>
              <CheckCircle2 className="size-4" />
              Picked Up — Confirm
            </Link>
          </Button>
        ) : null}
        {isAtDrop ? (
          <Button asChild className="w-full text-primary-foreground" size="lg">
            <Link href={`/delivery/orders/${order.id}/delivered`}>
              <CheckCircle2 className="size-4" />
              Delivered — Confirm
            </Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/delivery"
      className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
    >
      <ArrowLeft className="size-4" /> Back
    </Link>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
      {children}
    </p>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="flex items-center gap-2 text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="max-w-[60%] text-right font-medium text-foreground">
        {value}
      </span>
    </div>
  );
}
