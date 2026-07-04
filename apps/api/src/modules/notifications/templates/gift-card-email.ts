import type { RenderedEmailTemplate } from "@/modules/notifications/notification.types.js";
import {
  type EmailDetail,
  type EmailHighlight,
  renderBrandedEmail,
} from "@/modules/notifications/templates/layout.js";

export type GiftCardEmailPayload = {
  templateKey: string;
  recipientName: string;
  code?: string | null;
  value?: string | null;
  amount?: string | null;
  balance?: string | null;
  outletName?: string | null;
  expiresAt?: string | null;
};

export function renderGiftCardIssuedEmail(
  payload: GiftCardEmailPayload,
): RenderedEmailTemplate {
  return renderGiftCardEmail(payload, {
    subject: "You've received a Daddy's Kitchen gift card",
    headline: "You've received a gift card.",
    body: "Use this code at checkout when ordering from Daddy's Kitchen.",
  });
}

export function renderGiftCardRedeemedEmail(
  payload: GiftCardEmailPayload,
): RenderedEmailTemplate {
  return renderGiftCardEmail(payload, {
    subject: "Your gift card was used",
    headline: "Your gift card was used.",
    body: "We've recorded a redemption against your gift card.",
  });
}

export function renderGiftCardExhaustedEmail(
  payload: GiftCardEmailPayload,
): RenderedEmailTemplate {
  return renderGiftCardEmail(payload, {
    subject: "Your gift card balance is now zero",
    headline: "Your gift card has been fully used.",
    body: "Thanks for using your Daddy's Kitchen gift card.",
  });
}

function renderGiftCardEmail(
  payload: GiftCardEmailPayload,
  copy: { subject: string; headline: string; body: string },
): RenderedEmailTemplate {
  const lines = [
    `Hi ${payload.recipientName},`,
    "",
    copy.headline,
    copy.body,
    "",
    payload.code ? `Gift card code: ${payload.code}` : null,
    payload.value ? `Value: ${payload.value}` : null,
    payload.amount ? `Amount used: ${payload.amount}` : null,
    payload.balance ? `Remaining balance: ${payload.balance}` : null,
    payload.outletName ? `Outlet: ${payload.outletName}` : null,
    payload.expiresAt ? `Expires: ${payload.expiresAt}` : null,
  ].filter((line): line is string => line !== null);

  const highlight: EmailHighlight | undefined = payload.code
    ? { label: "Gift card code", value: payload.code }
    : undefined;

  const details: EmailDetail[] = [
    ...(payload.value ? [{ label: "Value", value: payload.value }] : []),
    ...(payload.amount ? [{ label: "Amount used", value: payload.amount }] : []),
    ...(payload.balance
      ? [{ label: "Remaining balance", value: payload.balance }]
      : []),
    ...(payload.outletName
      ? [{ label: "Outlet", value: payload.outletName }]
      : []),
    ...(payload.expiresAt ? [{ label: "Expires", value: payload.expiresAt }] : []),
  ];

  return renderBrandedEmail(
    {
      subject: copy.subject,
      sectionLabel: "Gift card",
      preheader: copy.headline,
      greeting: `Hi ${payload.recipientName},`,
      headline: copy.headline,
      paragraphs: [copy.body],
      highlight,
      details,
    },
    lines.join("\n"),
  );
}
