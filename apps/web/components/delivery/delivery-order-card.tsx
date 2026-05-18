"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";

import type { DeliveryOrderCardDto } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import {
  deliveryStatusLabel,
  deliveryStatusTone,
} from "./delivery-status";

type DeliveryOrderCardProps = {
  order: DeliveryOrderCardDto;
};

function formatRef(value: string) {
  return value.startsWith("#") ? value : `#${value}`;
}

export function DeliveryOrderCard({ order }: DeliveryOrderCardProps) {
  const ref = formatRef(order.displayReference);
  const tone = deliveryStatusTone(order.assignmentStatus);

  return (
    <Card className="overflow-hidden border-border">
      <CardContent className="space-y-4 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-bold tracking-tight text-foreground">
              {ref}
            </p>
            {order.kitchenName ? (
              <p className="truncate text-sm font-semibold text-foreground">
                {order.kitchenName}
              </p>
            ) : null}
            <Badge
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
              variant="secondary"
            >
              Delivery
            </Badge>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
              tone,
            )}
          >
            {deliveryStatusLabel(order.assignmentStatus)}
          </span>
        </div>

        <div className="space-y-1.5 text-sm text-muted-foreground">
          <p className="flex items-start gap-2">
            <ArrowUp className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <span className="truncate text-foreground">
              {order.pickupAddressShort ?? "Pickup location"}
            </span>
          </p>
          <p className="flex items-start gap-2">
            <ArrowDown className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <span className="truncate text-foreground">
              {order.dropAddressShort ?? "Drop location"}
            </span>
          </p>
        </div>

        <Button asChild className="w-full" size="sm">
          <Link href={`/delivery/orders/${order.id}`}>View Order</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
