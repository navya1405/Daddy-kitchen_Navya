import type { OrderStatus } from "@repo/db";

import type { RenderedEmailTemplate } from "@/modules/notifications/notification.types.js";

export type OrderEmailPayload = {
  templateKey: string;
  orderReference: string;
  customerName: string;
  outletName: string;
  fulfillmentType: string;
  scheduledFor: string | null;
  total: string;
  paymentStatus: string;
  trackingUrl: string;
  cancellationReason?: string | null;
  refundStatus?: string | null;
};

const statusCopy: Partial<
  Record<OrderStatus, { subject: string; headline: string; body: string }>
> = {
  confirmed: {
    subject: "Your order has been accepted",
    headline: "Your order has been accepted.",
    body: "The outlet has accepted your order and will start preparing it soon.",
  },
  cancelled: {
    subject: "Your order has been cancelled",
    headline: "Your order has been cancelled.",
    body: "The outlet has cancelled this order. Check your order page for the latest details.",
  },
  preparing: {
    subject: "Your order is being prepared",
    headline: "Your order is being prepared.",
    body: "The kitchen has started preparing your order.",
  },
  ready: {
    subject: "Your order is ready for pickup",
    headline: "Your order is ready.",
    body: "Your order is ready. Please collect it from the outlet when you arrive.",
  },
  collected: {
    subject: "Your order has been collected",
    headline: "Your order has been collected.",
    body: "Thanks for ordering from Daddy's Kitchen.",
  },
  completed: {
    subject: "Your order is complete",
    headline: "Your order is complete.",
    body: "Thanks for ordering from Daddy's Kitchen.",
  },
};

export function renderOrderPlacedEmail(
  payload: OrderEmailPayload,
): RenderedEmailTemplate {
  return renderOrderEmail(payload, {
    subject: `Order ${payload.orderReference} received`,
    headline: "Thanks, we received your order.",
    body: "We'll let you know when the outlet accepts it and as it moves through the kitchen.",
  });
}

export function renderPreorderCancelledEmail(
  payload: OrderEmailPayload,
): RenderedEmailTemplate {
  const details = [
    payload.cancellationReason
      ? `Cancellation reason: ${payload.cancellationReason}`
      : null,
    payload.refundStatus ? `Refund status: ${payload.refundStatus}` : null,
  ].filter(Boolean);

  return renderOrderEmail(payload, {
    subject: `Preorder ${payload.orderReference} cancelled`,
    headline: "Your preorder has been cancelled.",
    body: ["We've recorded your preorder cancellation.", ...details].join("\n"),
  });
}

export function renderOrderStatusEmail(
  status: OrderStatus,
  payload: OrderEmailPayload,
): RenderedEmailTemplate | null {
  const copy = statusCopy[status];

  return copy ? renderOrderEmail(payload, copy) : null;
}

function renderOrderEmail(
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
    `Fulfilment: ${payload.fulfillmentType}`,
    payload.scheduledFor ? `Scheduled for: ${payload.scheduledFor}` : null,
    `Total: ${payload.total}`,
    `Payment: ${payload.paymentStatus}`,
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
