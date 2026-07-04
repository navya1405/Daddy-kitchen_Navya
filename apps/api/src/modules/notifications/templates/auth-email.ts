import type { RenderedEmailTemplate } from "@/modules/notifications/notification.types.js";
import { renderBrandedEmail } from "@/modules/notifications/templates/layout.js";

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
    sectionLabel: "Verification",
    headline: "Confirm your email address.",
    body: "Use the code below to finish verifying your Daddy's Kitchen account.",
  });
}

export function renderPasswordResetOtpEmail(
  payload: AuthEmailPayload,
): RenderedEmailTemplate {
  return renderAuthOtpEmail(payload, {
    subject: "Reset your password",
    sectionLabel: "Security",
    headline: "Reset your password.",
    body: "Use the code below to set a new password for your Daddy's Kitchen account. If you didn't request this, you can safely ignore this email.",
  });
}

export type WelcomeEmailPayload = {
  templateKey: string;
  name: string | null;
  appUrl: string | null;
};

export function renderWelcomeEmail(
  payload: WelcomeEmailPayload,
): RenderedEmailTemplate {
  const name = payload.name?.trim();
  const lines = [
    `Hi ${name || "there"},`,
    "",
    "Welcome to Daddy's Kitchen!",
    "Your account is all set up. We're delighted to have you with us.",
    "Browse our kitchens, discover new dishes, and place your first order whenever you're ready.",
  ];

  if (payload.appUrl) {
    lines.push("", `Start exploring: ${payload.appUrl}`);
  }

  lines.push("", "Happy eating,", "The Daddy's Kitchen team");

  return renderBrandedEmail(
    {
      subject: "Welcome to Daddy's Kitchen!",
      sectionLabel: "Welcome",
      preheader: "Your account is all set up.",
      greeting: `Hi ${name || "there"},`,
      headline: "Welcome to Daddy's Kitchen!",
      paragraphs: [
        "Your account is all set up. We're delighted to have you with us.",
        "Browse our kitchens, discover new dishes, and place your first order whenever you're ready.",
      ],
      button: payload.appUrl
        ? { label: "Start exploring", url: payload.appUrl }
        : undefined,
      closing: ["Happy eating,", "The Daddy's Kitchen team"],
    },
    lines.join("\n"),
  );
}

function renderAuthOtpEmail(
  payload: AuthEmailPayload,
  copy: {
    subject: string;
    sectionLabel: string;
    headline: string;
    body: string;
  },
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

  return renderBrandedEmail(
    {
      subject: copy.subject,
      sectionLabel: copy.sectionLabel,
      preheader: `Your code: ${payload.otp}`,
      greeting: "Hi,",
      headline: copy.headline,
      paragraphs: [copy.body],
      highlight: {
        label: "Your code",
        value: payload.otp,
        caption: `Valid for ${payload.expiresInMinutes} minutes`,
      },
      callout: {
        title: "Didn't request this?",
        body: "Someone may have entered your email by mistake. Just ignore this — no action needed.",
      },
    },
    lines.join("\n"),
  );
}
