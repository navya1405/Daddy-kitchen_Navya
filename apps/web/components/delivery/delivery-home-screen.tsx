"use client";

import { useState } from "react";

import type { DeliveryAssignmentBucket } from "@repo/shared";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDeliveryOrders } from "@/hooks/delivery/use-delivery-orders";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";

import { DeliveryOrdersList } from "./delivery-orders-list";

const TABS: Array<{ value: DeliveryAssignmentBucket; label: string }> = [
  { value: "assigned", label: "To do" },
  { value: "active", label: "On the way" },
  { value: "completed", label: "Done" },
];

export function DeliveryHomeScreen() {
  const [bucket, setBucket] = useState<DeliveryAssignmentBucket>("assigned");
  const outletCode = useCurrentOutletCode();
  const assignedQuery = useDeliveryOrders("assigned", { outletCode });
  const activeQuery = useDeliveryOrders("active", { outletCode });
  const assignedCount = assignedQuery.data?.length ?? 0;
  const activeCount = activeQuery.data?.length ?? 0;
  const openCount = assignedCount + activeCount;

  return (
    <section className="space-y-4 px-4 py-5">
      <header className="space-y-0.5">
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Today
        </h1>
        <p className="text-sm text-muted-foreground">
          {openCount > 0
            ? `${openCount} order${openCount === 1 ? "" : "s"} to handle`
            : "Nothing to do right now"}
        </p>
      </header>

      <Tabs
        value={bucket}
        onValueChange={(value) => setBucket(value as DeliveryAssignmentBucket)}
      >
        <TabsList className="h-11 w-full">
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="flex-1">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <DeliveryOrdersList
        bucket={bucket}
        emptyLabel={
          bucket === "assigned"
            ? "No new orders"
            : bucket === "active"
              ? "Nothing on the way"
              : "No finished deliveries yet"
        }
      />
    </section>
  );
}
