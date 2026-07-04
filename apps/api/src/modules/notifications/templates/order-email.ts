import type { OrderStatus } from "@repo/db";

import type { RenderedEmailTemplate } from "@/modules/notifications/notification.types.js";
import {
  type EmailDetail,
  renderBrandedEmail,
} from "@/modules/notifications/templates/layout.js";

export type OrderEmailPayload = {
  templateKey: string;
  orderReference: string;
  customerName: string;
  outletName: string;
  fulfillmentType: string;
  scheduledFor: string | null;
  total: string;
  currencyCode: string;
  paymentStatus: string;
  trackingUrl: string;
  cancellationReason?: string | null;
  refundStatus?: string | null;
  /** Formatted refund amount (e.g. "£41.03") when a refund is being issued. */
  refundAmount?: string | null;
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
    body: "The outlet has cancelled this order. If you were charged, any refund will be processed automatically.",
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

export function renderOrderCancelledEmail(
  payload: OrderEmailPayload,
): RenderedEmailTemplate {
  const reason = payload.cancellationReason?.trim() || null;
  const refundAmount = payload.refundAmount?.trim() || null;

  // Refund copy: an explicit amount means we've queued a refund to the original
  // payment method; its absence means the customer was never charged online.
  const refundBody = refundAmount
    ? `We're refunding ${refundAmount} to your original payment method. Refunds usually appear within 5–10 business days, depending on your bank.`
    : "You haven't been charged for this order, so there's nothing to refund.";

  const intro =
    "The outlet has cancelled this order. We're sorry for the inconvenience.";

  const lines = [
    `Hi ${payload.customerName},`,
    "",
    "Your order has been cancelled.",
    intro,
    refundBody,
    reason ? `Cancellation reason: ${reason}` : null,
    "",
    `Order: ${payload.orderReference}`,
    `Outlet: ${payload.outletName}`,
    `Fulfilment: ${payload.fulfillmentType}`,
    payload.scheduledFor ? `Scheduled for: ${payload.scheduledFor}` : null,
    `Total: ${payload.total}`,
    `Payment: ${payload.paymentStatus}`,
    "",
    `View order details: ${payload.trackingUrl}`,
  ].filter((line): line is string => line !== null);

  const details: EmailDetail[] = [
    { label: "Order", value: payload.orderReference },
    { label: "Outlet", value: payload.outletName },
    { label: "Fulfilment", value: payload.fulfillmentType },
    ...(payload.scheduledFor
      ? [{ label: "Scheduled for", value: payload.scheduledFor }]
      : []),
    { label: "Total", value: payload.total },
    { label: "Payment", value: payload.paymentStatus },
  ];

  const callouts = [
    {
      title: refundAmount ? `Refund of ${refundAmount}` : "No charge",
      body: refundBody,
      tone: "success" as const,
    },
    ...(reason
      ? [
          {
            title: "Cancellation reason",
            body: reason,
            tone: "neutral" as const,
          },
        ]
      : []),
  ];

  return renderBrandedEmail(
    {
      subject: "Your order has been cancelled",
      sectionLabel: "Order cancelled",
      preheader: refundAmount
        ? `We're refunding ${refundAmount} to your original payment method.`
        : "Your order has been cancelled.",
      greeting: `Hi ${payload.customerName},`,
      headline: "Your order has been cancelled.",
      paragraphs: [intro],
      details,
      button: { label: "View order details", url: payload.trackingUrl },
      callouts,
    },
    lines.join("\n"),
  );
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

  const details: EmailDetail[] = [
    { label: "Order", value: payload.orderReference },
    { label: "Outlet", value: payload.outletName },
    { label: "Fulfilment", value: payload.fulfillmentType },
    ...(payload.scheduledFor
      ? [{ label: "Scheduled for", value: payload.scheduledFor }]
      : []),
    { label: "Total", value: payload.total },
    { label: "Payment", value: payload.paymentStatus },
  ];

  return renderBrandedEmail(
    {
      subject: copy.subject,
      sectionLabel: "Order update",
      preheader: copy.headline,
      greeting: `Hi ${payload.customerName},`,
      headline: copy.headline,
      paragraphs: copy.body.split("\n").filter(Boolean),
      details,
      button: { label: "Track your order", url: payload.trackingUrl },
    },
    lines.join("\n"),
  );
}
