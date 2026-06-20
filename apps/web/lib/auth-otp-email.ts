import nodemailer, { type Transporter } from "nodemailer";

import { prisma } from "@repo/db";

type AuthOtpType =
  | "sign-in"
  | "email-verification"
  | "forget-password"
  | "change-email";

type SendAuthOtpEmailInput = {
  email: string;
  otp: string;
  type: AuthOtpType;
};

type RenderedEmail = {
  templateKey: string;
  subject: string;
  text: string;
  html: string;
};

type SmtpConfig = {
  host?: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from?: string;
  replyTo?: string;
};

const AUTH_OTP_EXPIRES_IN_MINUTES = 5;

let cachedTransporter: Transporter | null = null;

export async function sendAuthOtpEmail(input: SendAuthOtpEmailInput) {
  const rendered = renderAuthOtpEmail(input);

  if (!rendered) {
    return;
  }

  let notificationId: string | null = null;

  try {
    const user = await prisma.user.findFirst({
      where: { email: input.email },
      select: { id: true },
    });

    const notification = await prisma.notification.create({
      data: {
        userId: user?.id ?? null,
        channel: "email",
        templateKey: rendered.templateKey,
        recipient: input.email,
        subject: rendered.subject,
        payload: {
          requestedPayload: {
            templateKey: rendered.templateKey,
            expiresInMinutes: AUTH_OTP_EXPIRES_IN_MINUTES,
          },
        },
        status: "pending",
      },
      select: { id: true },
    });
    notificationId = notification.id;

    const delivery = await sendSmtpEmail({
      to: input.email,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
    });

    await prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: "sent",
        sentAt: new Date(),
        errorMessage: null,
        payload: {
          requestedPayload: {
            templateKey: rendered.templateKey,
            expiresInMinutes: AUTH_OTP_EXPIRES_IN_MINUTES,
          },
          provider: {
            messageId: delivery.messageId ?? null,
            accepted: delivery.accepted,
            rejected: delivery.rejected,
          },
        },
      },
    });
  } catch (error) {
    if (notificationId) {
      await prisma.notification.update({
        where: { id: notificationId },
        data: {
          status: "failed",
          errorMessage:
            error instanceof Error ? error.message : "Unknown SMTP send failure.",
        },
      });
    }

    console.error("auth otp email failed", {
      templateKey: rendered.templateKey,
      error: error instanceof Error ? error.message : "Unknown SMTP send failure.",
    });
  }
}

async function sendSmtpEmail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
}) {
  const config = readSmtpConfig();

  assertSmtpConfigured(config);

  const response = await getSmtpTransporter().sendMail({
    from: config.from,
    replyTo: config.replyTo,
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html,
  });

  return {
    messageId: response.messageId,
    accepted: response.accepted.map(String),
    rejected: response.rejected.map(String),
  };
}

function getSmtpTransporter() {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  const config = readSmtpConfig();

  assertSmtpConfigured(config);

  cachedTransporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth:
      config.user && config.pass
        ? {
            user: config.user,
            pass: config.pass,
          }
        : undefined,
  });

  return cachedTransporter;
}

function readSmtpConfig(): SmtpConfig {
  return {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: parseBoolean(process.env.SMTP_SECURE),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM,
    replyTo: process.env.SMTP_REPLY_TO,
  };
}

function assertSmtpConfigured(config: SmtpConfig) {
  if (!config.host || !config.from) {
    throw new Error("SMTP email is not configured.");
  }
}

function renderAuthOtpEmail(input: SendAuthOtpEmailInput): RenderedEmail | null {
  if (input.type === "email-verification") {
    return renderAuthOtpTemplate(input.otp, {
      templateKey: "auth.verification_otp",
      subject: "Verify your email address",
      headline: "Confirm your email address.",
      body: "Use the code below to finish verifying your Daddy's Kitchen account.",
    });
  }

  if (input.type === "forget-password") {
    return renderAuthOtpTemplate(input.otp, {
      templateKey: "auth.password_reset_otp",
      subject: "Reset your password",
      headline: "Reset your password.",
      body: "Use the code below to set a new password for your Daddy's Kitchen account. If you didn't request this, you can safely ignore this email.",
    });
  }

  return null;
}

function renderAuthOtpTemplate(
  otp: string,
  copy: {
    templateKey: string;
    subject: string;
    headline: string;
    body: string;
  },
): RenderedEmail {
  const lines = [
    "Hi,",
    "",
    copy.headline,
    copy.body,
    "",
    `Code: ${otp}`,
    `This code expires in ${AUTH_OTP_EXPIRES_IN_MINUTES} minutes.`,
  ];

  return {
    templateKey: copy.templateKey,
    subject: copy.subject,
    text: lines.join("\n"),
    html: lines
      .map((line) => (line ? `<p>${escapeHtml(line)}</p>` : "<br>"))
      .join("\n"),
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

function parseBoolean(value: string | undefined) {
  if (!value) {
    return false;
  }

  return value.trim().toLowerCase() === "true" || value.trim() === "1";
}
