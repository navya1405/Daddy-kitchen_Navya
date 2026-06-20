import { Prisma, prisma } from "@repo/db";

import { sendSmtpEmail } from "@/modules/notifications/email-provider.js";

type SendEmailNotificationInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  templateKey?: string;
  payload?: Prisma.InputJsonValue;
  userId?: string | null;
  orderId?: string | null;
};

export async function sendEmailNotification(input: SendEmailNotificationInput) {
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId ?? null,
      orderId: input.orderId ?? null,
      channel: "email",
      templateKey: input.templateKey ?? "manual_test",
      recipient: input.to,
      subject: input.subject,
      payload: input.payload ?? Prisma.JsonNull,
      status: "pending",
    },
  });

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

    return {
      notificationId: notification.id,
      status: "sent" as const,
      providerMessageId: delivery.messageId ?? null,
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

    throw error;
  }
}
