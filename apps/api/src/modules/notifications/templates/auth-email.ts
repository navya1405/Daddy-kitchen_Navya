import type { RenderedEmailTemplate } from "@/modules/notifications/notification.types.js";

export type AuthEmailPayload = {
  templateKey: string;
  otp: string;
  expiresInMinutes: number;
};

export function renderEmailVerificationOtpEmail(
  payload: AuthEmailPayload,
): RenderedEmailTemplate {
  return renderAuthOtpEmail(payload, {
    subject: "Verify your email address",
    headline: "Confirm your email address.",
    body: "Use the code below to finish verifying your Daddy's Kitchen account.",
  });
}

export function renderPasswordResetOtpEmail(
  payload: AuthEmailPayload,
): RenderedEmailTemplate {
  return renderAuthOtpEmail(payload, {
    subject: "Reset your password",
    headline: "Reset your password.",
    body: "Use the code below to set a new password for your Daddy's Kitchen account. If you didn't request this, you can safely ignore this email.",
  });
}

function renderAuthOtpEmail(
  payload: AuthEmailPayload,
  copy: { subject: string; headline: string; body: string },
): RenderedEmailTemplate {
  const lines = [
    "Hi,",
    "",
    copy.headline,
    copy.body,
    "",
    `Code: ${payload.otp}`,
    `This code expires in ${payload.expiresInMinutes} minutes.`,
  ];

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
