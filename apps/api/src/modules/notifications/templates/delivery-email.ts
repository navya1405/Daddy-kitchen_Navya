import type { DeliveryStatus } from "@repo/db";

import type { RenderedEmailTemplate } from "@/modules/notifications/notification.types.js";
import type { OrderEmailPayload } from "@/modules/notifications/templates/order-email.js";

const deliveryCopy: Partial<
  Record<DeliveryStatus, { subject: string; headline: string; body: string }>
> = {
  assigned: {
    subject: "Your delivery has been assigned",
    headline: "Your delivery has been assigned.",
    body: "The outlet has assigned your order for delivery.",
  },
  picked_up: {
    subject: "Your order is on the way",
    headline: "Your order is on the way.",
    body: "Your order has left the outlet and is heading to you.",
  },
  en_route: {
    subject: "Your order is on the way",
    headline: "Your order is on the way.",
    body: "Your order has left the outlet and is heading to you.",
  },
  delivered: {
    subject: "Your order has been delivered",
    headline: "Your order has been delivered.",
    body: "Thanks for ordering from Daddy's Kitchen.",
  },
  failed: {
    subject: "We could not complete your delivery",
    headline: "We could not complete your delivery.",
    body: "The delivery could not be completed. Please check your order page for the latest details.",
  },
};

export function renderDeliveryStatusEmail(
  status: DeliveryStatus,
  payload: OrderEmailPayload,
): RenderedEmailTemplate | null {
  const copy = deliveryCopy[status];

  return copy ? renderDeliveryEmail(payload, copy) : null;
}

function renderDeliveryEmail(
  payload: OrderEmailPayload,
  copy: { subject: string; headline: string; body: string },
): RenderedEmailTemplate {
  const lines = [
    `Hi ${payload.customerName},`,
    "",
    copy.headline,
    copy.body,
    "",
    `Order: ${payload.orderReference}`,
    `Outlet: ${payload.outletName}`,
    payload.scheduledFor ? `Scheduled for: ${payload.scheduledFor}` : null,
    "",
    `Track your order: ${payload.trackingUrl}`,
  ].filter((line): line is string => line !== null);

  const html = lines
    .map((line) => (line ? `<p>${escapeHtml(line)}</p>` : "<br>"))
    .join("\n");

  return {
    subject: copy.subject,
    text: lines.join("\n"),
    html,
  };
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
