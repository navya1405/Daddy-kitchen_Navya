import nodemailer, { type Transporter } from "nodemailer";

import { ExternalServiceError } from "@/errors/external-service-error.js";

type SendSmtpEmailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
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

let cachedTransporter: Transporter | null = null;

export async function sendSmtpEmail(input: SendSmtpEmailInput) {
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
  const missing = [
    ["SMTP_HOST", config.host],
    ["SMTP_FROM", config.from],
  ].flatMap(([key, value]) => (value ? [] : [key]));

  if (missing.length > 0) {
    throw new ExternalServiceError(
      "SMTP email is not configured.",
      missing.map((key) => ({ key })),
      "SMTP_NOT_CONFIGURED",
    );
  }
}

function parseBoolean(value: string | undefined) {
  if (!value) {
    return false;
  }

  return value.trim().toLowerCase() === "true" || value.trim() === "1";
}
