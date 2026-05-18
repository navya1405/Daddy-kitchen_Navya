import type { z } from "zod";
import type { kdsDeliveryStatusSchema } from "@repo/shared";

export type DeliveryAssignmentStatus = z.infer<typeof kdsDeliveryStatusSchema>;

export function deliveryStatusLabel(status: DeliveryAssignmentStatus): string {
  switch (status) {
    case "pending":
      return "Pending";
    case "assigned":
      return "New Assignment";
    case "accepted":
      return "Accepted";
    case "picked_up":
      return "Picked Up";
    case "en_route":
      return "En Route";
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
