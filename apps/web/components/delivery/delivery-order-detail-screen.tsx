"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Navigation,
  Phone,
  Store,
} from "lucide-react";

import type { DeliveryDropDto, DeliveryPickupDto } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  MapsProvider,
  hasGoogleMapsBrowserKey,
} from "@/components/maps/maps-provider";
import { StaticDestinationMap } from "@/components/maps/static-destination-map";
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

export function DeliveryOrderDetailScreen({
  orderId,
}: DeliveryOrderDetailScreenProps) {
  const query = useDeliveryOrder(orderId);

  if (query.isLoading) {
    return (
      <div className="space-y-4 px-4 py-5">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="space-y-4 px-4 py-5">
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
  const collectCod = order.paymentMethod === "cod" && amountToCollect > 0;
  const eta = order.assignment?.estimatedDeliveryMinutes;

  return (
    <div className="space-y-4 px-4 pb-28 pt-5">
      <BackLink />

      <header className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight">{ref}</h1>
        <span
          className={cn(
            "rounded-full border px-2.5 py-1 text-[0.6875rem] font-semibold",
            tone,
          )}
        >
          {deliveryStatusLabel(order.assignmentStatus)}
        </span>
      </header>

      {collectCod ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3">
          <span className="text-sm font-semibold text-foreground">
            Collect on delivery
          </span>
          <span className="text-base font-bold text-foreground">
            {formatMoney(amountToCollect, order.currencyCode, "en-GB")}
          </span>
        </div>
      ) : null}

      <Card className="border-border">
        <CardContent className="space-y-0 p-0">
          <RouteStop
            icon={<Store className="size-4" />}
            label="Pick up from"
            title={order.pickup.outletName}
            address={pickupAddress}
            phone={order.pickup.phone}
            routeUrl={pickupRouteUrl}
            navLabel="Navigate to kitchen"
            highlight={!isAtDrop && !isComplete}
          />
          <div className="ml-[2.35rem] h-4 border-l-2 border-dashed border-border" />
          <RouteStop
            icon={<MapPin className="size-4" />}
            label="Deliver to"
            title={order.drop.recipientName}
            address={dropAddress}
            phone={order.drop.contactPhone}
            routeUrl={dropRouteUrl}
            navLabel="Navigate to customer"
            instructions={order.drop.instructions}
            highlight={isAtDrop}
          />
        </CardContent>
      </Card>

      {hasGoogleMapsBrowserKey() &&
      order.drop.latitude != null &&
      order.drop.longitude != null ? (
        <MapsProvider>
          <StaticDestinationMap
            lat={order.drop.latitude}
            lng={order.drop.longitude}
          />
        </MapsProvider>
      ) : null}

      <Card className="border-border">
        <CardContent className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <SectionTitle>Order</SectionTitle>
            <span className="text-xs font-medium text-muted-foreground">
              {eta ? `${eta} min ETA` : "No ETA set"}
            </span>
          </div>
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
          <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
            <span className="text-muted-foreground">
              {collectCod ? "Collect" : "Paid"}
            </span>
            <span className="font-bold text-foreground">
              {collectCod
                ? formatMoney(amountToCollect, order.currencyCode, "en-GB")
                : formatMoney(
                    order.paymentSummary.totalMinor,
                    order.currencyCode,
                    "en-GB",
                  )}
            </span>
          </div>
        </CardContent>
      </Card>

      {order.customerNote ? (
        <div className="rounded-xl border border-border bg-muted/30 p-4">
          <SectionTitle>Note from customer</SectionTitle>
          <p className="mt-1 text-sm text-foreground">{order.customerNote}</p>
        </div>
      ) : null}

      {!isComplete ? (
        <div
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card px-4 py-3"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}
        >
          <div className="mx-auto w-full max-w-md">
            {isAtDrop ? (
              <Button asChild size="lg" className="h-12 w-full text-base">
                <Link href={`/delivery/orders/${order.id}/delivered`}>
                  <CheckCircle2 className="size-5" />
                  Reached destination
                </Link>
              </Button>
            ) : (
              <Button asChild size="lg" className="h-12 w-full text-base">
                <Link href={`/delivery/orders/${order.id}/picked-up`}>
                  <CheckCircle2 className="size-5" />
                  Arrived at restaurant
                </Link>
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function RouteStop({
  icon,
  label,
  title,
  address,
  phone,
  routeUrl,
  navLabel,
  instructions,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  title: string;
  address: string;
  phone: string | null;
  routeUrl: string | null;
  navLabel: string;
  instructions?: string | null;
  highlight?: boolean;
}) {
  return (
    <div className="p-4">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
            highlight
              ? "bg-primary text-primary-foreground"
              : "bg-primary/10 text-primary",
          )}
        >
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="text-base font-bold leading-snug text-foreground">
            {title}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">{address}</p>
          {phone ? (
            <a
              href={`tel:${phone}`}
              className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
            >
              <Phone className="size-3.5" />
              {phone}
            </a>
          ) : null}
          {instructions ? (
            <p className="mt-2 flex items-start gap-2 text-sm text-foreground">
              <Badge variant="secondary" className="shrink-0">
                Note
              </Badge>
              <span>{instructions}</span>
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 pl-11">
        {phone ? (
          <Button asChild variant="outline" size="lg" className="h-12">
            <a href={`tel:${phone}`}>
              <Phone className="size-4" />
              Call
            </a>
          </Button>
        ) : (
          <span />
        )}
        {routeUrl ? (
          <Button
            asChild
            variant={highlight ? "default" : "outline"}
            size="lg"
            className="h-12"
          >
            <a href={routeUrl} target="_blank" rel="noreferrer" aria-label={navLabel}>
              <Navigation className="size-4" />
              Navigate
            </a>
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
