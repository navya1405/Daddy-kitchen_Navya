import type { RenderedEmailTemplate } from "@/modules/notifications/notification.types.js";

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

  const html = lines
    .map((line) => (line ? `<p>${escapeHtml(line)}</p>` : "<br>"))
    .join("\n");

  return {
    subject: `${payload.outletName} replied to your review`,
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
