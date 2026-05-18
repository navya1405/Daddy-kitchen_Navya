"use client";

import { Inbox } from "lucide-react";

import type {
  DeliveryAssignmentBucket,
  DeliveryOrderCardDto,
} from "@repo/shared";

import { Skeleton } from "@/components/ui/skeleton";
import { useDeliveryOrders } from "@/hooks/delivery/use-delivery-orders";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";

import { DeliveryOrderCard } from "./delivery-order-card";

type DeliveryOrdersListProps = {
  bucket: DeliveryAssignmentBucket;
  emptyLabel?: string;
};

export function DeliveryOrdersList({
  bucket,
  emptyLabel,
}: DeliveryOrdersListProps) {
  const outletCode = useCurrentOutletCode();
  const query = useDeliveryOrders(bucket, { outletCode });

  if (query.isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-40 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm font-medium text-destructive">
        Couldn&apos;t load orders. Pull down to retry.
      </p>
    );
  }

  const orders: DeliveryOrderCardDto[] = query.data ?? [];

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Inbox className="size-6" />
        </div>
        <p className="text-sm font-semibold text-foreground">
          {emptyLabel ?? "Nothing here yet"}
        </p>
        <p className="text-xs text-muted-foreground">
          New assignments will show up automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {orders.map((order) => (
        <DeliveryOrderCard key={order.id} order={order} />
      ))}
    </div>
  );
}
