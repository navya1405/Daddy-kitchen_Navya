import type { RefundStatus } from "@repo/db";

import type { RenderedEmailTemplate } from "@/modules/notifications/notification.types.js";
import {
  type EmailDetail,
  renderBrandedEmail,
} from "@/modules/notifications/templates/layout.js";

export type PaymentEmailPayload = {
  templateKey: string;
  orderReference: string;
  customerName: string;
  outletName: string;
  amount: string;
  remainingBalance?: string | null;
  trackingUrl: string;
  failureMessage?: string | null;
};

const refundCopy: Partial<
  Record<RefundStatus, { subject: string; headline: string; body: string }>
> = {
  completed: {
    subject: "Your refund has been completed",
    headline: "Your refund has been completed.",
    body: "The refund has been processed for your order.",
  },
  initiated: {
    subject: "Your refund has been initiated",
    headline: "Your refund has been initiated.",
    body: "The payment provider has accepted the refund request.",
  },
  failed: {
    subject: "Your refund could not be completed",
    headline: "Your refund could not be completed.",
    body: "We could not complete the refund. Please check your order page for the latest details.",
  },
};

export function renderPaymentSucceededEmail(
  payload: PaymentEmailPayload,
): RenderedEmailTemplate {
  return renderPaymentEmail(payload, {
    subject: "Payment received",
    headline: "Your payment was successful.",
    body: "We've received your payment for this order.",
  });
}

export function renderPaymentFailedEmail(
  payload: PaymentEmailPayload,
): RenderedEmailTemplate {
  return renderPaymentEmail(payload, {
    subject: "Payment failed",
    headline: "Your payment could not be completed.",
    body: payload.failureMessage
      ? `Payment failed: ${payload.failureMessage}`
      : "Please check your order page if you need to try again.",
  });
}

export function renderRefundCreatedEmail(
  payload: PaymentEmailPayload,
): RenderedEmailTemplate {
  return renderPaymentEmail(payload, {
    subject: "Refund requested",
    headline: "Your refund has been requested.",
    body: "We'll let you know when the refund is completed.",
  });
}

export function renderRefundStatusEmail(
  status: RefundStatus,
  payload: PaymentEmailPayload,
): RenderedEmailTemplate | null {
  const copy = refundCopy[status];

  return copy ? renderPaymentEmail(payload, copy) : null;
}

function renderPaymentEmail(
  payload: PaymentEmailPayload,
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
    `Amount: ${payload.amount}`,
    payload.remainingBalance
      ? `Remaining balance: ${payload.remainingBalance}`
      : null,
    "",
    `View your order: ${payload.trackingUrl}`,
  ].filter((line): line is string => line !== null);

  const details: EmailDetail[] = [
    { label: "Order", value: payload.orderReference },
    { label: "Outlet", value: payload.outletName },
    { label: "Amount", value: payload.amount },
    ...(payload.remainingBalance
      ? [{ label: "Remaining balance", value: payload.remainingBalance }]
      : []),
  ];

  return renderBrandedEmail(
    {
      subject: copy.subject,
      sectionLabel: "Payment",
      preheader: copy.headline,
      greeting: `Hi ${payload.customerName},`,
      headline: copy.headline,
      paragraphs: copy.body.split("\n").filter(Boolean),
      details,
      button: { label: "View your order", url: payload.trackingUrl },
    },
    lines.join("\n"),
  );
}
