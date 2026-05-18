"use client";

import { useState } from "react";

import type { DeliveryAssignmentBucket } from "@repo/shared";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDeliveryOrders } from "@/hooks/delivery/use-delivery-orders";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";

import { DeliveryOrdersList } from "./delivery-orders-list";

const TABS: Array<{ value: DeliveryAssignmentBucket; label: string }> = [
  { value: "assigned", label: "New" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
];

export function DeliveryHomeScreen() {
  const [bucket, setBucket] = useState<DeliveryAssignmentBucket>("assigned");
  const outletCode = useCurrentOutletCode();
  const assignedQuery = useDeliveryOrders("assigned", { outletCode });
  const assignedCount = assignedQuery.data?.length ?? 0;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 md:px-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          My Orders
        </h1>
        <p className="text-sm text-muted-foreground">
          {assignedCount > 0
            ? `${assignedCount} assigned today`
            : "No new assignments right now"}
        </p>
      </header>

      <Tabs
        value={bucket}
        onValueChange={(value) =>
          setBucket(value as DeliveryAssignmentBucket)
        }
      >
        <TabsList className="w-full">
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
            ? "No new assignments"
            : bucket === "active"
              ? "Nothing in progress"
              : "No completed runs yet"
        }
      />
    </section>
  );
}
