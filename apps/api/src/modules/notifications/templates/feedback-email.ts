import type { RenderedEmailTemplate } from "@/modules/notifications/notification.types.js";
import { renderBrandedEmail } from "@/modules/notifications/templates/layout.js";

export type FeedbackReplyEmailPayload = {
  templateKey: string;
  orderReference: string;
  customerName: string;
  outletName: string;
  brandName: string;
  rating: number;
  reviewText: string | null;
  replyMessage: string;
  orderUrl: string;
};

export function renderFeedbackReplyEmail(
  payload: FeedbackReplyEmailPayload,
): RenderedEmailTemplate {
  const lines = [
    `Hi ${payload.customerName},`,
    "",
    `${payload.outletName} replied to your review for ${payload.brandName}.`,
    "",
    `Your review: ${payload.rating}/5${payload.reviewText ? ` - ${payload.reviewText}` : ""}`,
    "",
    "Their reply:",
    payload.replyMessage,
    "",
    `Order: ${payload.orderReference}`,
    `View your order: ${payload.orderUrl}`,
  ];

  return renderBrandedEmail(
    {
      subject: `${payload.outletName} replied to your review`,
      sectionLabel: "Review reply",
      preheader: `${payload.outletName} replied to your review.`,
      greeting: `Hi ${payload.customerName},`,
      headline: `${payload.outletName} replied to your review.`,
      paragraphs: [
        `Your review: ${payload.rating}/5${
          payload.reviewText ? ` — ${payload.reviewText}` : ""
        }`,
      ],
      callout: {
        title: "Their reply",
        body: payload.replyMessage,
      },
      details: [{ label: "Order", value: payload.orderReference }],
      button: { label: "View your order", url: payload.orderUrl },
    },
    lines.join("\n"),
  );
}
