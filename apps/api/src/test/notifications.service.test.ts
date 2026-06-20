import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  notificationCreate: vi.fn(),
  notificationFindUnique: vi.fn(),
  notificationUpdate: vi.fn(),
}));

const emailProviderMocks = vi.hoisted(() => ({
  sendSmtpEmail: vi.fn(),
}));

const loggerMocks = vi.hoisted(() => ({
  child: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));

vi.mock("@repo/db", () => ({
  Prisma: {},
  prisma: {
    notification: {
      create: dbMocks.notificationCreate,
      findUnique: dbMocks.notificationFindUnique,
      update: dbMocks.notificationUpdate,
    },
  },
}));

vi.mock("@/modules/notifications/email-provider.js", () => ({
  sendSmtpEmail: emailProviderMocks.sendSmtpEmail,
}));

vi.mock("@/lib/logger.js", () => ({
  logger: loggerMocks,
}));

describe("notification service", () => {
  beforeEach(() => {
    vi.resetModules();
    dbMocks.notificationCreate.mockReset();
    dbMocks.notificationFindUnique.mockReset();
    dbMocks.notificationUpdate.mockReset();
    emailProviderMocks.sendSmtpEmail.mockReset();
    loggerMocks.child.mockReset();
    loggerMocks.error.mockReset();
    loggerMocks.info.mockReset();
    loggerMocks.child.mockReturnValue({
      error: loggerMocks.error,
      info: loggerMocks.info,
    });
  });

  it("marks a notification sent after successful provider delivery", async () => {
    dbMocks.notificationCreate.mockResolvedValue({
      id: "notification-1",
      status: "pending",
    });
    emailProviderMocks.sendSmtpEmail.mockResolvedValue({
      messageId: "smtp-message-1",
      accepted: ["customer@example.com"],
      rejected: [],
    });

    const { sendEmailNotification } =
      await import("@/modules/notifications/notifications.service.js");

    await expect(
      sendEmailNotification({
        to: "customer@example.com",
        subject: "Order update",
        text: "Your order is ready.",
        templateKey: "order.ready_for_pickup",
        payload: { orderId: "order-1" },
      }),
    ).resolves.toEqual({
      notificationId: "notification-1",
      status: "sent",
      providerMessageId: "smtp-message-1",
      skipped: false,
    });

    expect(dbMocks.notificationCreate).toHaveBeenCalledWith({
      data: {
        userId: null,
        orderId: null,
        channel: "email",
        templateKey: "order.ready_for_pickup",
        idempotencyKey: null,
        recipient: "customer@example.com",
        subject: "Order update",
        payload: { requestedPayload: { orderId: "order-1" } },
        status: "pending",
      },
    });
    expect(dbMocks.notificationUpdate).toHaveBeenCalledWith({
      where: { id: "notification-1" },
      data: {
        status: "sent",
        sentAt: expect.any(Date),
        errorMessage: null,
        payload: {
          requestedPayload: { orderId: "order-1" },
          provider: {
            messageId: "smtp-message-1",
            accepted: ["customer@example.com"],
            rejected: [],
          },
        },
      },
    });
  });

  it("marks provider failures failed without throwing by default", async () => {
    const failure = new Error("SMTP down");

    dbMocks.notificationCreate.mockResolvedValue({
      id: "notification-2",
      status: "pending",
    });
    emailProviderMocks.sendSmtpEmail.mockRejectedValue(failure);

    const { sendEmailNotification } =
      await import("@/modules/notifications/notifications.service.js");

    await expect(
      sendEmailNotification({
        to: "customer@example.com",
        subject: "Order update",
        text: "Your order is ready.",
      }),
    ).resolves.toEqual({
      notificationId: "notification-2",
      status: "failed",
      providerMessageId: null,
      skipped: false,
    });

    expect(dbMocks.notificationUpdate).toHaveBeenCalledWith({
      where: { id: "notification-2" },
      data: {
        status: "failed",
        errorMessage: "SMTP down",
      },
    });
    expect(loggerMocks.error).toHaveBeenCalledWith(
      expect.objectContaining({
        event: "notification.failed",
        notificationId: "notification-2",
      }),
      "notification.failed",
    );
  });

  it("throws provider failures when strict failure behavior is requested", async () => {
    const failure = new Error("SMTP down");

    dbMocks.notificationCreate.mockResolvedValue({
      id: "notification-3",
      status: "pending",
    });
    emailProviderMocks.sendSmtpEmail.mockRejectedValue(failure);

    const { sendEmailNotification } =
      await import("@/modules/notifications/notifications.service.js");

    await expect(
      sendEmailNotification({
        to: "customer@example.com",
        subject: "Order update",
        text: "Your order is ready.",
        throwOnFailure: true,
      }),
    ).rejects.toThrow("SMTP down");

    expect(dbMocks.notificationUpdate).toHaveBeenCalledWith({
      where: { id: "notification-3" },
      data: {
        status: "failed",
        errorMessage: "SMTP down",
      },
    });
  });

  it("skips provider delivery for sent idempotency replays", async () => {
    dbMocks.notificationCreate.mockRejectedValue({ code: "P2002" });
    dbMocks.notificationFindUnique.mockResolvedValue({
      id: "notification-4",
      status: "sent",
    });

    const { sendEmailNotification } =
      await import("@/modules/notifications/notifications.service.js");

    await expect(
      sendEmailNotification({
        to: "customer@example.com",
        subject: "Order update",
        text: "Your order is ready.",
        idempotencyKey: "order.ready:order-1:email:customer@example.com",
      }),
    ).resolves.toEqual({
      notificationId: "notification-4",
      status: "sent",
      providerMessageId: null,
      skipped: true,
    });

    expect(dbMocks.notificationFindUnique).toHaveBeenCalledWith({
      where: {
        idempotencyKey: "order.ready:order-1:email:customer@example.com",
      },
      select: {
        id: true,
        status: true,
        updatedAt: true,
      },
    });
    expect(emailProviderMocks.sendSmtpEmail).not.toHaveBeenCalled();
    expect(dbMocks.notificationUpdate).not.toHaveBeenCalled();
  });

  it("skips recently pending replays to avoid racing an in-flight send", async () => {
    dbMocks.notificationCreate.mockRejectedValue({ code: "P2002" });
    dbMocks.notificationFindUnique.mockResolvedValue({
      id: "notification-5",
      status: "pending",
      updatedAt: new Date(),
    });

    const { sendEmailNotification } =
      await import("@/modules/notifications/notifications.service.js");

    await expect(
      sendEmailNotification({
        to: "customer@example.com",
        subject: "Order update",
        text: "Your order is ready.",
        idempotencyKey: "order.ready:order-1:email:customer@example.com",
      }),
    ).resolves.toEqual({
      notificationId: "notification-5",
      status: "pending",
      providerMessageId: null,
      skipped: true,
    });

    expect(emailProviderMocks.sendSmtpEmail).not.toHaveBeenCalled();
    expect(dbMocks.notificationUpdate).not.toHaveBeenCalled();
  });

  it("retries a notification stuck pending past the threshold", async () => {
    dbMocks.notificationCreate.mockRejectedValue({ code: "P2002" });
    dbMocks.notificationFindUnique.mockResolvedValue({
      id: "notification-6",
      status: "pending",
      updatedAt: new Date(Date.now() - 10 * 60 * 1000),
    });
    dbMocks.notificationUpdate.mockResolvedValue({
      id: "notification-6",
      status: "pending",
    });
    emailProviderMocks.sendSmtpEmail.mockResolvedValue({
      messageId: "smtp-message-6",
      accepted: ["customer@example.com"],
      rejected: [],
    });

    const { sendEmailNotification } =
      await import("@/modules/notifications/notifications.service.js");

    await expect(
      sendEmailNotification({
        to: "customer@example.com",
        subject: "Order update",
        text: "Your order is ready.",
        idempotencyKey: "order.ready:order-1:email:customer@example.com",
      }),
    ).resolves.toEqual({
      notificationId: "notification-6",
      status: "sent",
      providerMessageId: "smtp-message-6",
      skipped: false,
    });

    expect(emailProviderMocks.sendSmtpEmail).toHaveBeenCalledOnce();
  });
});
