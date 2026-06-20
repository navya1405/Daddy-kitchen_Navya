import { Prisma, prisma } from "@repo/db";

import { sendSmtpEmail } from "@/modules/notifications/email-provider.js";
import {
  logNotificationFailed,
  logNotificationSent,
  logNotificationSkipped,
} from "@/modules/notifications/notification-logger.js";

// A notification left `pending` longer than this is assumed to be a crashed
// prior attempt (created the row, died before the provider call) and is safe to
// retry. Anything more recent is treated as an in-flight concurrent send.
const PENDING_RETRY_THRESHOLD_MS = 5 * 60 * 1000;

type SendEmailNotificationInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  templateKey?: string;
  idempotencyKey?: string;
  payload?: Prisma.InputJsonValue;
  userId?: string | null;
  orderId?: string | null;
  throwOnFailure?: boolean;
};

export async function sendEmailNotification(input: SendEmailNotificationInput) {
  const templateKey = input.templateKey ?? "manual_test";
  const pendingNotification = await createPendingEmailNotification(
    input,
    templateKey,
  );
  const notification = pendingNotification.notification;

  if (!pendingNotification.shouldSend) {
    logNotificationSkipped({
      notificationId: notification.id,
      channel: "email",
      templateKey,
      idempotencyKey: input.idempotencyKey ?? null,
    });

    return {
      notificationId: notification.id,
      status: pendingNotification.replayStatus,
      providerMessageId: null,
      skipped: true,
    };
  }

  try {
    const delivery = await sendSmtpEmail({
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });

    await prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: "sent",
        sentAt: new Date(),
        errorMessage: null,
        payload: {
          requestedPayload: input.payload ?? null,
          provider: {
            messageId: delivery.messageId ?? null,
            accepted: delivery.accepted,
            rejected: delivery.rejected,
          },
        },
      },
    });

    logNotificationSent({
      notificationId: notification.id,
      channel: "email",
      templateKey,
      idempotencyKey: input.idempotencyKey ?? null,
    });

    return {
      notificationId: notification.id,
      status: "sent" as const,
      providerMessageId: delivery.messageId ?? null,
      skipped: false,
    };
  } catch (error) {
    await prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: "failed",
        errorMessage:
          error instanceof Error ? error.message : "Unknown SMTP send failure.",
      },
    });

    logNotificationFailed(
      {
        notificationId: notification.id,
        channel: "email",
        templateKey,
        idempotencyKey: input.idempotencyKey ?? null,
      },
      error,
    );

    if (input.throwOnFailure) {
      throw error;
    }

    return {
      notificationId: notification.id,
      status: "failed" as const,
      providerMessageId: null,
      skipped: false,
    };
  }
}

async function createPendingEmailNotification(
  input: SendEmailNotificationInput,
  templateKey: string,
) {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId: input.userId ?? null,
        orderId: input.orderId ?? null,
        channel: "email",
        templateKey,
        idempotencyKey: input.idempotencyKey ?? null,
        recipient: input.to,
        subject: input.subject,
        payload: buildNotificationPayload(input.payload),
        status: "pending",
      },
    });

    return { notification, shouldSend: true as const };
  } catch (error) {
    if (!input.idempotencyKey || !isUniqueConstraintError(error)) {
      throw error;
    }

    const existing = await prisma.notification.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      select: {
        id: true,
        status: true,
        updatedAt: true,
      },
    });

    if (!existing) {
      throw error;
    }

    if (existing.status === "sent") {
      return {
        notification: existing,
        shouldSend: false as const,
        replayStatus: existing.status,
      };
    }

    if (existing.status === "pending") {
      const stuckForMs = Date.now() - existing.updatedAt.getTime();

      if (stuckForMs < PENDING_RETRY_THRESHOLD_MS) {
        return {
          notification: existing,
          shouldSend: false as const,
          replayStatus: existing.status,
        };
      }
    }

    const notification = await prisma.notification.update({
      where: { id: existing.id },
      data: {
        status: "pending",
        errorMessage: null,
        payload: buildNotificationPayload(input.payload),
      },
    });

    return { notification, shouldSend: true as const };
  }
}

function buildNotificationPayload(payload: Prisma.InputJsonValue | undefined) {
  return {
    requestedPayload: payload ?? null,
  } satisfies Prisma.InputJsonObject;
}

function isUniqueConstraintError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}
