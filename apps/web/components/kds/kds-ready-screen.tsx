"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import type {
  DeliveryStaffAvailabilityDto,
  KdsOrderCardDto,
} from "@repo/shared";

import { KdsOrderItemsList } from "@/components/kds/kds-order-items-list";
import { Button } from "@/components/ui/button";
import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSetKdsDeliveryAssignment } from "@/hooks/kds/use-kds-delivery-actions";
import { useKdsDeliveryStaff } from "@/hooks/kds/use-kds-delivery-staff";
import { useKdsList } from "@/hooks/kds/use-kds-list";

function formatOrderRef(ref: string) {
  return ref.startsWith("#") ? ref : `#${ref}`;
}

function formatClock(iso: string | null): string {
  if (!iso) return "--";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "--";
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function elapsedSeconds(order: KdsOrderCardDto): number {
  if (!order.confirmedAt || !order.readyAt) return 0;
  const from = new Date(order.confirmedAt).getTime();
  const to = new Date(order.readyAt).getTime();
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.max(0, Math.round((to - from) / 1000));
}

function fmtDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function vehicleLabel(vehicle: DeliveryStaffAvailabilityDto["vehicle"]) {
  if (!vehicle?.type) return "Vehicle not set";
  const type = vehicle.type.replace(/_/g, " ");
  return vehicle.registration ? `${type} · ${vehicle.registration}` : type;
}

function assignmentLabel(count: number) {
  if (count === 0) return "Free now";
  if (count === 1) return "1 active order";
  return `${count} active orders`;
}

export function KdsReadyScreen() {
  const query = useKdsList({ station: "kitchen", view: "ready" });
  const deliveryStaffQuery = useKdsDeliveryStaff();
  const assignDelivery = useSetKdsDeliveryAssignment();
  const readyOrders = useMemo(() => query.data?.orders ?? [], [query.data]);
  const riders = deliveryStaffQuery.data ?? [];
  const riderById = useMemo(
    () => new Map(riders.map((rider) => [rider.id, rider])),
    [riders],
  );
  const [assignmentTarget, setAssignmentTarget] =
    useState<KdsOrderCardDto | null>(null);
  const [selectedRiderId, setSelectedRiderId] = useState("");
  const [assignmentError, setAssignmentError] = useState<string | null>(null);

  const stats = useMemo(() => {
    if (readyOrders.length === 0) {
      return { total: 0, delivery: 0, pickup: 0, avgSec: 0 };
    }

    const parsed = readyOrders.map(elapsedSeconds).filter((s) => s > 0);
    return {
      total: readyOrders.length,
      delivery: readyOrders.filter(
        (order) => order.fulfillmentType === "delivery",
      ).length,
      pickup: readyOrders.filter((order) => order.fulfillmentType === "pickup")
        .length,
      avgSec: parsed.length
        ? Math.round(
            parsed.reduce((sum, value) => sum + value, 0) / parsed.length,
          )
        : 0,
    };
  }, [readyOrders]);

  function openAssignment(order: KdsOrderCardDto) {
    setAssignmentTarget(order);
    setSelectedRiderId(order.deliveryAssignment?.partnerUserId ?? "");
    setAssignmentError(null);
  }

  function confirmAssignment() {
    if (!assignmentTarget) return;

    const selectedRider = riderById.get(selectedRiderId);
    if (!selectedRider) {
      setAssignmentError("Select a delivery rider.");
      return;
    }

    if (!selectedRider.isActive) {
      setAssignmentError("Select an available delivery rider.");
      return;
    }

    assignDelivery.mutate(
      {
        orderId: assignmentTarget.id,
        body: { partnerUserId: selectedRiderId, status: "assigned" },
      },
      {
        onSuccess: () => setAssignmentTarget(null),
        onError: (err) => {
          setAssignmentError(
            err instanceof Error ? err.message : "Failed to assign delivery.",
          );
        },
      },
    );
  }

  return (
    <>
      <div className="px-4 pb-10 md:px-8 md:pb-14">
        <p className="border-b border-[#EDE4D8] py-4 text-center text-sm font-semibold text-muted-foreground md:text-base">
          Kitchen Ready Handoff - assign riders or send pickup orders to counter
          {query.isFetching && !query.isLoading ? " / refreshing" : ""}
        </p>

        {query.isError ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <span>
              {query.error instanceof Error
                ? query.error.message
                : "Could not load ready orders."}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => query.refetch()}
            >
              Retry
            </Button>
          </div>
        ) : null}

        <div className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-[#E5DAC8] bg-[#EDE4D8] md:grid-cols-4">
          {[
            {
              label: "Ready",
              value: String(stats.total),
              color: "text-emerald-700",
            },
            {
              label: "Delivery",
              value: String(stats.delivery),
              color: "text-teal-700",
            },
            {
              label: "Pickup",
              value: String(stats.pickup),
              color: "text-sky-700",
            },
            { label: "Avg Prep", value: fmtDuration(stats.avgSec), color: "" },
          ].map((cell) => (
            <div
              key={cell.label}
              className="flex flex-col items-center justify-center bg-[#FFF9F2] px-4 py-6 text-center md:border-r md:border-[#EDE4D8] md:last:border-r-0"
            >
              <p className={`text-4xl font-bold tabular-nums ${cell.color}`}>
                {cell.value}
              </p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                {cell.label}
              </p>
            </div>
          ))}
        </div>

        {query.isLoading ? (
          <div className="mt-8">
            <KdsReadyTableShimmer />
          </div>
        ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-[#E5DAC8]">
          <table className="min-w-[900px] w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#EDE4D4]">
                {[
                  "",
                  "Order ID",
                  "Items",
                  "Fulfilment",
                  "Accepted",
                  "Ready",
                  "Elapsed",
                  "Rider",
                  "Actions",
                ].map((head) => (
                  <th
                    key={`h-${head || "chk"}`}
                    className="px-4 py-3 text-xs font-bold uppercase tracking-[0.12em]"
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {readyOrders.map((row, index) => (
                <tr
                  key={row.id}
                  className={index % 2 === 0 ? "bg-[#FFF9F3]" : "bg-[#FDF5EC]"}
                >
                  <td className="px-4 py-3 text-emerald-600">Ready</td>
                  <td className="px-4 py-3 font-bold">
                    {formatOrderRef(row.displayReference)}
                  </td>
                  <td className="max-w-xs px-4 py-3 align-top">
                    <KdsOrderItemsList
                      items={row.items}
                      variant="compact"
                      maxVisible={4}
                      expandable
                    />
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {row.fulfillmentType}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {formatClock(row.confirmedAt)}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {formatClock(row.readyAt)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-emerald-700 tabular-nums">
                    {fmtDuration(elapsedSeconds(row))}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {row.fulfillmentType === "delivery"
                      ? row.deliveryAssignment?.partnerUserId
                        ? (riderById.get(row.deliveryAssignment.partnerUserId)
                            ?.name ?? "Assigned rider")
                        : "Unassigned"
                      : "Counter"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                      >
                        <Link href={`/kds/ready/${row.id}`}>View</Link>
                      </Button>
                      {row.fulfillmentType === "delivery" ? (
                        <Button
                          type="button"
                          size="sm"
                          className="rounded-full"
                          onClick={() => openAssignment(row)}
                        >
                          {row.deliveryAssignment?.partnerUserId
                            ? "Reassign"
                            : "Assign rider"}
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {!query.isLoading && readyOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-6 text-center text-sm text-muted-foreground"
                  >
                    No orders ready for handoff.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        )}
      </div>

      <Dialog
        open={!!assignmentTarget}
        onOpenChange={(open) => {
          if (!open) {
            setAssignmentTarget(null);
            setSelectedRiderId("");
            setAssignmentError(null);
          }
        }}
      >
        <DialogContent className="max-w-lg sm:max-w-lg">
          {assignmentTarget ? (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">
                  Assign rider -{" "}
                  {formatOrderRef(assignmentTarget.displayReference)}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                  <span>
                    Free riders are shown first, followed by riders with more
                    active orders.
                  </span>
                  {deliveryStaffQuery.isFetching ? (
                    <span>Refreshing</span>
                  ) : null}
                </div>
                {deliveryStaffQuery.isError ? (
                  <div className="rounded-xl border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs font-semibold text-destructive">
                    {deliveryStaffQuery.error instanceof Error
                      ? deliveryStaffQuery.error.message
                      : "Could not load delivery staff."}
                  </div>
                ) : null}
                <div className="max-h-[22rem] space-y-2 overflow-y-auto pr-1">
                  {riders.map((rider) => {
                    const isSelected = selectedRiderId === rider.id;
                    const isFree = rider.activeAssignmentCount === 0;

                    return (
                      <button
                        key={rider.id}
                        type="button"
                        disabled={!rider.isActive}
                        className={`w-full rounded-2xl border p-3 text-left transition ${
                          isSelected
                            ? "border-primary bg-primary-50 shadow-[0_0_0_3px] shadow-primary/10"
                            : "border-border bg-card hover:border-primary/40"
                        } ${!rider.isActive ? "cursor-not-allowed opacity-50" : ""}`}
                        onClick={() => setSelectedRiderId(rider.id)}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-bold leading-tight">
                              {rider.name}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {rider.staffCode} · {vehicleLabel(rider.vehicle)}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                              isFree
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {assignmentLabel(rider.activeAssignmentCount)}
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                          <span>{rider.phone ?? "No phone"}</span>
                          <span>{rider.email}</span>
                          {!rider.isActive ? (
                            <span className="font-semibold text-destructive">
                              Unavailable
                            </span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                  {!deliveryStaffQuery.isLoading && riders.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
                      No delivery staff found for this outlet.
                    </div>
                  ) : null}
                  {deliveryStaffQuery.isLoading ? (
                    <DeliveryStaffListShimmer />
                  ) : null}
                </div>
                {assignmentError ? (
                  <p className="text-xs font-semibold text-destructive">
                    {assignmentError}
                  </p>
                ) : null}
                <Button
                  className="w-full rounded-xl py-6 text-base font-bold"
                  type="button"
                  disabled={
                    assignDelivery.isPending ||
                    !riderById.get(selectedRiderId)?.isActive
                  }
                  onClick={confirmAssignment}
                >
                  {assignDelivery.isPending ? "Assigning..." : "Assign rider"}
                </Button>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function DeliveryStaffListShimmer() {
  return (
    <div className="space-y-2 px-3 py-2" aria-hidden>
      {Array.from({ length: 2 }, (_, index) => (
        <div
          key={index}
          className="rounded-xl border border-border bg-card p-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1.5">
              <Shimmer className="h-4 w-28" />
              <Shimmer className="h-3 w-36" />
            </div>
            <Shimmer className="h-6 w-16 rounded-full" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Shimmer className="h-3 w-24" />
            <Shimmer className="h-3 w-32" />
          </div>
        </div>
      ))}
    </div>
  );
}

function KdsReadyTableShimmer() {
  const headers = [
    "",
    "Order ID",
    "Items",
    "Fulfilment",
    "Accepted",
    "Ready",
    "Elapsed",
    "Rider",
    "Actions",
  ];

  return (
    <div
      className="overflow-x-auto rounded-2xl border border-[#E5DAC8]"
      aria-hidden
    >
      <table className="min-w-[900px] w-full border-collapse text-left text-sm">
        <thead>
          <tr className="bg-[#EDE4D4]">
            {headers.map((head) => (
              <th
                key={`h-${head || "chk"}`}
                className="px-4 py-3 text-xs font-bold uppercase tracking-[0.12em]"
              >
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 6 }, (_, index) => (
            <tr
              key={index}
              className={index % 2 === 0 ? "bg-[#FFF9F3]" : "bg-[#FDF5EC]"}
            >
              <td className="px-4 py-3">
                <Shimmer className="h-4 w-12" />
              </td>
              <td className="px-4 py-3">
                <Shimmer className="h-4 w-20" />
              </td>
              <td className="px-4 py-3">
                <Shimmer className="h-4 w-32" />
              </td>
              <td className="px-4 py-3">
                <Shimmer className="h-4 w-16" />
              </td>
              <td className="px-4 py-3">
                <Shimmer className="h-4 w-14" />
              </td>
              <td className="px-4 py-3">
                <Shimmer className="h-4 w-14" />
              </td>
              <td className="px-4 py-3">
                <Shimmer className="h-4 w-12" />
              </td>
              <td className="px-4 py-3">
                <Shimmer className="h-4 w-20" />
              </td>
              <td className="px-4 py-3">
                <Shimmer className="h-8 w-24 rounded-full" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
