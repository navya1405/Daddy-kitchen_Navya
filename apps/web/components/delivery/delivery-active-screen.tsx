"use client";

import { useDeliveryOrders } from "@/hooks/delivery/use-delivery-orders";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";

import { DeliveryOrdersList } from "./delivery-orders-list";

export function DeliveryActiveScreen() {
  const outletCode = useCurrentOutletCode();
  const query = useDeliveryOrders("active", { outletCode });
  const count = query.data?.length ?? 0;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 md:px-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Active Deliveries
        </h1>
        <p className="text-sm text-muted-foreground">
          {count === 0
            ? "Nothing in progress"
            : `${count} order${count === 1 ? "" : "s"} in progress`}
        </p>
      </header>

      <DeliveryOrdersList bucket="active" emptyLabel="Nothing in progress" />
    </section>
  );
}
