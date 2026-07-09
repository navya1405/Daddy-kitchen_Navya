"use client";

import Link from "next/link";
import { ChevronRight, MapPin, Store } from "lucide-react";

import type { DeliveryOrderCardDto } from "@repo/shared";

import { Card } from "@/components/ui/card";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

import {
  deliveryNextActionLabel,
  deliveryStatusLabel,
  deliveryStatusTone,
} from "./delivery-status";

type DeliveryOrderCardProps = {
  order: DeliveryOrderCardDto;
};

function formatRef(value: string) {
  return value.startsWith("#") ? value : `#${value}`;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DeliveryOrderCard({ order }: DeliveryOrderCardProps) {
  const ref = formatRef(order.displayReference);
  const tone = deliveryStatusTone(order.assignmentStatus);
  const nextAction = deliveryNextActionLabel(order.assignmentStatus);
  const collectMinor = order.paymentSummary.balanceDueMinor;
  const collectCod = order.paymentMethod === "cod" && collectMinor > 0;
  const cardDate = order.deliveredAt ?? order.placedAt;

  return (
    <Link href={`/delivery/orders/${order.id}`} className="block">
      <Card className="overflow-hidden border-border transition-colors active:bg-muted/40">
        <div className="flex items-start justify-between gap-3 px-4 pt-4">
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-tight text-foreground">
              {ref}
            </p>
            <p className="mt-0.5 text-xs font-medium text-muted-foreground">
              {formatDateTime(cardDate)}
            </p>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2.5 py-1 text-[0.6875rem] font-semibold",
              tone,
            )}
          >
            {deliveryStatusLabel(order.assignmentStatus)}
          </span>
        </div>

        <div className="space-y-3 px-4 py-4">
          <RouteRow
            icon={<Store className="size-4" />}
            label="Pick up from"
            value={
              order.kitchenName ??
              order.pickupAddressShort ??
              "Kitchen"
            }
          />
          <div className="ml-2 h-3 border-l-2 border-dashed border-border" />
          <RouteRow
            icon={<MapPin className="size-4" />}
            label="Deliver to"
            value={order.dropAddressShort ?? order.customerNameShort}
          />
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/30 px-4 py-3">
          {collectCod ? (
            <span className="text-sm font-bold text-foreground">
              Collect{" "}
              {formatMoney(collectMinor, order.currencyCode, "en-GB")}
            </span>
          ) : (
            <span className="text-sm font-medium text-muted-foreground">
              {order.estimatedDeliveryMinutes
                ? `${order.estimatedDeliveryMinutes} min to customer`
                : "Prepaid order"}
            </span>
          )}
          <span className="flex items-center gap-1 text-sm font-semibold text-primary">
            {nextAction ?? "View"}
            <ChevronRight className="size-4" />
          </span>
        </div>
      </Card>
    </Link>
  );
}

function RouteRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <p className="text-sm font-semibold leading-snug text-foreground">
          {value}
        </p>
      </div>
    </div>
  );
}
