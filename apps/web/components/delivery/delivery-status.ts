import type { z } from "zod";
import type { kdsDeliveryStatusSchema } from "@repo/shared";

export type DeliveryAssignmentStatus = z.infer<typeof kdsDeliveryStatusSchema>;

export function deliveryStatusLabel(status: DeliveryAssignmentStatus): string {
  switch (status) {
    case "pending":
    case "assigned":
      return "New";
    case "accepted":
      return "Accepted";
    case "picked_up":
      return "Picked up";
    case "en_route":
      return "On the way";
    case "delivered":
      return "Delivered";
    case "failed":
      return "Failed";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
}

/** The verb for the rider's next step, used on card and detail CTAs. */
export function deliveryNextActionLabel(
  status: DeliveryAssignmentStatus,
): string | null {
  switch (status) {
    case "pending":
    case "assigned":
    case "accepted":
      return "Go to pickup";
    case "picked_up":
    case "en_route":
      return "On the way to customer";
    default:
      return null;
  }
}

export function deliveryStatusTone(status: DeliveryAssignmentStatus): string {
  switch (status) {
    case "assigned":
    case "pending":
      return "border-primary/30 bg-primary/10 text-primary";
    case "accepted":
      return "border-info/30 bg-info/10 text-info";
    case "picked_up":
      return "border-warning/30 bg-warning/10 text-warning";
    case "en_route":
      return "border-info/30 bg-info/10 text-info";
    case "delivered":
      return "border-success/30 bg-success/10 text-success";
    case "failed":
    case "cancelled":
      return "border-destructive/30 bg-destructive/10 text-destructive";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}
