import type { DeliveryStatus } from "@repo/db";

import type { RenderedEmailTemplate } from "@/modules/notifications/notification.types.js";
import {
  type EmailDetail,
  renderBrandedEmail,
} from "@/modules/notifications/templates/layout.js";
import type { OrderEmailPayload } from "@/modules/notifications/templates/order-email.js";

export type DeliveryDriverAssignedEmailPayload = {
  templateKey: string;
  driverName: string;
  orderReference: string;
  outletName: string;
  pickupAddress: string | null;
  customerName: string;
  dropAddress: string;
  cashToCollect: string | null;
  deliveryUrl: string;
};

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

export function renderDeliveryDriverAssignedEmail(
  payload: DeliveryDriverAssignedEmailPayload,
): RenderedEmailTemplate {
  const cashLine = payload.cashToCollect
    ? `Cash to collect: ${payload.cashToCollect}`
    : "Cash to collect: none";
  const lines = [
    `Hi ${payload.driverName},`,
    "",
    "You have a new delivery assignment.",
    "Please head to the restaurant and confirm pickup after collecting the order.",
    "",
    `Order: ${payload.orderReference}`,
    `Pickup: ${payload.outletName}`,
    payload.pickupAddress ? `Pickup address: ${payload.pickupAddress}` : null,
    `Customer: ${payload.customerName}`,
    `Drop address: ${payload.dropAddress}`,
    cashLine,
    "",
    `Open delivery: ${payload.deliveryUrl}`,
  ].filter((line): line is string => line !== null);

  const details: EmailDetail[] = [
    { label: "Order", value: payload.orderReference },
    { label: "Pickup", value: payload.outletName },
    ...(payload.pickupAddress
      ? [{ label: "Pickup address", value: payload.pickupAddress }]
      : []),
    { label: "Customer", value: payload.customerName },
    { label: "Drop address", value: payload.dropAddress },
    { label: "Cash to collect", value: payload.cashToCollect ?? "None" },
  ];

  return renderBrandedEmail(
    {
      subject: `New delivery assigned: ${payload.orderReference}`,
      sectionLabel: "Delivery assignment",
      preheader: "You have a new delivery assignment.",
      greeting: `Hi ${payload.driverName},`,
      headline: "You have a new delivery assignment.",
      paragraphs: [
        "Please head to the restaurant and confirm pickup after collecting the order.",
      ],
      details,
      button: { label: "Open delivery", url: payload.deliveryUrl },
    },
    lines.join("\n"),
  );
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

  const details: EmailDetail[] = [
    { label: "Order", value: payload.orderReference },
    { label: "Outlet", value: payload.outletName },
    ...(payload.scheduledFor
      ? [{ label: "Scheduled for", value: payload.scheduledFor }]
      : []),
  ];

  return renderBrandedEmail(
    {
      subject: copy.subject,
      sectionLabel: "Delivery",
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
