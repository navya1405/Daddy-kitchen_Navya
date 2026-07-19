import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  orderFindFirst: vi.fn(),
  paymentFindFirst: vi.fn(),
  refundFindFirst: vi.fn(),
  giftCardFindFirst: vi.fn(),
  userMembershipFindFirst: vi.fn(),
  deliveryAssignmentFindFirst: vi.fn(),
  userFindFirst: vi.fn(),
  customerFeedbackFindFirst: vi.fn(),
}));

const configMocks = vi.hoisted(() => ({
  readEnv: vi.fn(),
  resolveMarketRuntimeConfig: vi.fn(),
}));

const notificationMocks = vi.hoisted(() => ({
  sendEmailNotification: vi.fn(),
  logNotificationWorkflowFailed: vi.fn(),
}));

vi.mock("@repo/db", () => ({
  Prisma: {},
  prisma: {
    order: {
      findFirst: dbMocks.orderFindFirst,
    },
    payment: {
      findFirst: dbMocks.paymentFindFirst,
    },
    refund: {
      findFirst: dbMocks.refundFindFirst,
    },
    giftCard: {
      findFirst: dbMocks.giftCardFindFirst,
    },
    userMembership: {
      findFirst: dbMocks.userMembershipFindFirst,
    },
    deliveryAssignment: {
      findFirst: dbMocks.deliveryAssignmentFindFirst,
    },
    user: {
      findFirst: dbMocks.userFindFirst,
    },
    customerFeedback: {
      findFirst: dbMocks.customerFeedbackFindFirst,
    },
  },
}));

vi.mock("@repo/config", () => ({
  readEnv: configMocks.readEnv,
  resolveMarketRuntimeConfig: configMocks.resolveMarketRuntimeConfig,
}));

vi.mock("@/modules/notifications/notifications.service.js", () => ({
  sendEmailNotification: notificationMocks.sendEmailNotification,
}));

vi.mock("@/modules/notifications/notification-logger.js", () => ({
  logNotificationWorkflowFailed:
    notificationMocks.logNotificationWorkflowFailed,
}));

describe("notification events", () => {
  beforeEach(() => {
    vi.resetModules();
    dbMocks.orderFindFirst.mockReset();
    dbMocks.paymentFindFirst.mockReset();
    dbMocks.refundFindFirst.mockReset();
    dbMocks.giftCardFindFirst.mockReset();
    dbMocks.userMembershipFindFirst.mockReset();
    dbMocks.deliveryAssignmentFindFirst.mockReset();
    dbMocks.userFindFirst.mockReset();
    dbMocks.customerFeedbackFindFirst.mockReset();
    configMocks.readEnv.mockReset();
    configMocks.resolveMarketRuntimeConfig.mockReset();
    notificationMocks.sendEmailNotification.mockReset();
    notificationMocks.logNotificationWorkflowFailed.mockReset();

    configMocks.readEnv.mockReturnValue({});
    configMocks.resolveMarketRuntimeConfig.mockReturnValue({
      locale: "en-GB",
      timezone: "Europe/London",
      publicUrl: "https://uk.example.com",
    });
  });

  it("sends an order placed email from the final order snapshot", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(orderRow());

    const { notifyOrderPlaced } =
      await import("@/modules/notifications/notification-events.js");

    await notifyOrderPlaced({ market: "UK", publicId: "clorder123456" });

    expect(dbMocks.orderFindFirst).toHaveBeenCalledWith({
      where: {
        market: "UK",
        id: undefined,
        publicId: "clorder123456",
      },
      include: expect.any(Object),
    });
    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "customer@example.com",
        templateKey: "order.placed",
        idempotencyKey: "order.placed:order-1:email:customer@example.com",
        userId: "user-1",
        orderId: "order-1",
        subject: "Order #123456 received",
      }),
    );
    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining(
          "Track your order: https://uk.example.com/orders/clorder123456",
        ),
      }),
    );
  });

  it("skips order emails when the order has no customer email", async () => {
    dbMocks.orderFindFirst.mockResolvedValue({
      ...orderRow(),
      customerEmail: null,
    });

    const { notifyOrderPlaced } =
      await import("@/modules/notifications/notification-events.js");

    await notifyOrderPlaced({ market: "UK", orderId: "order-1" });

    expect(notificationMocks.sendEmailNotification).not.toHaveBeenCalled();
  });

  it("does not fail the workflow when notification sending fails", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(orderRow());
    notificationMocks.sendEmailNotification.mockRejectedValue(
      new Error("SMTP down"),
    );

    const { notifyOrderPlaced } =
      await import("@/modules/notifications/notification-events.js");

    await expect(
      notifyOrderPlaced({ market: "UK", orderId: "order-1" }),
    ).resolves.toBeUndefined();

    expect(
      notificationMocks.logNotificationWorkflowFailed,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        templateKey: "order.placed",
      }),
      expect.any(Error),
    );
  });

  it("sends customer-facing status change emails", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(orderRow());

    const { notifyOrderStatusChanged } =
      await import("@/modules/notifications/notification-events.js");

    await notifyOrderStatusChanged({
      market: "UK",
      orderId: "order-1",
      previousStatus: "confirmed",
      nextStatus: "preparing",
    });

    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        templateKey: "order.preparing",
        subject: "Your order is being prepared",
      }),
    );
  });

  it("includes the cancellation reason in customer cancellation emails", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(orderRow());

    const { notifyOrderStatusChanged } =
      await import("@/modules/notifications/notification-events.js");

    await notifyOrderStatusChanged({
      market: "UK",
      orderId: "order-1",
      previousStatus: "confirmed",
      nextStatus: "cancelled",
      cancellationReason: "The outlet closed early.",
      refundEligibleMinor: 1299,
    });

    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        templateKey: "order.cancelled",
        subject: "Your order has been cancelled",
        text: expect.stringContaining(
          "Cancellation reason: The outlet closed early.",
        ),
        html: expect.stringContaining("Cancellation reason"),
      }),
    );

    const cancelCall = notificationMocks.sendEmailNotification.mock.calls.find(
      ([arg]) => arg.templateKey === "order.cancelled",
    );
    // Refund amount is formatted from the eligible minor units and surfaced in
    // both the plain-text and HTML bodies.
    expect(cancelCall?.[0].text).toContain("£12.99");
    expect(cancelCall?.[0].html).toContain("Refund of £12.99");
  });

  it("sends delivery assignment emails", async () => {
    dbMocks.orderFindFirst.mockResolvedValue({
      ...orderRow(),
      fulfillmentType: "delivery",
    });

    const { notifyDeliveryStatusChanged } =
      await import("@/modules/notifications/notification-events.js");

    await notifyDeliveryStatusChanged({
      market: "UK",
      orderId: "order-1",
      status: "assigned",
    });

    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        templateKey: "delivery.assigned",
        subject: "Your delivery has been assigned",
      }),
    );
  });

  it("maps picked up delivery status to en route email", async () => {
    dbMocks.orderFindFirst.mockResolvedValue({
      ...orderRow(),
      fulfillmentType: "delivery",
    });

    const { notifyDeliveryStatusChanged } =
      await import("@/modules/notifications/notification-events.js");

    await notifyDeliveryStatusChanged({
      market: "UK",
      orderId: "order-1",
      status: "picked_up",
    });

    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        templateKey: "delivery.en_route",
        subject: "Your order is on the way",
        idempotencyKey: "delivery.en_route:order-1:email:customer@example.com",
      }),
    );
  });

  it("sends delivery assignment emails to the assigned driver", async () => {
    dbMocks.deliveryAssignmentFindFirst.mockResolvedValue(
      deliveryAssignmentRow(),
    );

    const { notifyDeliveryDriverAssigned } = await import(
      "@/modules/notifications/notification-events.js"
    );

    await notifyDeliveryDriverAssigned({
      market: "UK",
      orderId: "order-1",
      partnerUserId: "driver-user-1",
    });

    expect(dbMocks.deliveryAssignmentFindFirst).toHaveBeenCalledWith({
      where: {
        partnerUserId: "driver-user-1",
        order: {
          market: "UK",
          id: "order-1",
          publicId: undefined,
        },
      },
      include: expect.any(Object),
    });
    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "driver@example.com",
        templateKey: "delivery.driver_assigned",
        subject: "New delivery assigned: #123456",
        idempotencyKey:
          "delivery.driver_assigned:assignment-1:2026-06-01T10:00:00.000Z:email:driver@example.com",
        userId: "driver-user-1",
        orderId: "order-1",
      }),
    );
    const call = notificationMocks.sendEmailNotification.mock.calls[0]![0];
    expect(call.text).toContain("Hi Delivery Driver,");
    expect(call.text).toContain("Pickup: Daddy's Kitchen Central");
    expect(call.text).toContain("Drop address: 12 Baker Street, London, NW1 6XE");
    expect(call.text).toContain("Cash to collect: £34.19");
    expect(call.text).toContain(
      "Open delivery: https://uk.example.com/delivery/orders/order-1",
    );
  });

  it("sends delivery delivered and failed emails", async () => {
    dbMocks.orderFindFirst.mockResolvedValue({
      ...orderRow(),
      fulfillmentType: "delivery",
    });

    const { notifyDeliveryStatusChanged } =
      await import("@/modules/notifications/notification-events.js");

    await notifyDeliveryStatusChanged({
      market: "UK",
      orderId: "order-1",
      status: "delivered",
    });
    await notifyDeliveryStatusChanged({
      market: "UK",
      orderId: "order-1",
      status: "failed",
    });

    expect(notificationMocks.sendEmailNotification).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        templateKey: "delivery.delivered",
        subject: "Your order has been delivered",
      }),
    );
    expect(notificationMocks.sendEmailNotification).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        templateKey: "delivery.failed",
        subject: "We could not complete your delivery",
      }),
    );
  });

  it("skips delivery statuses that should not email customers", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(orderRow());

    const { notifyDeliveryStatusChanged } =
      await import("@/modules/notifications/notification-events.js");

    await notifyDeliveryStatusChanged({
      market: "UK",
      orderId: "order-1",
      status: "accepted",
    });

    expect(dbMocks.orderFindFirst).not.toHaveBeenCalled();
    expect(notificationMocks.sendEmailNotification).not.toHaveBeenCalled();
  });

  it("sends payment succeeded emails with remaining balance", async () => {
    dbMocks.paymentFindFirst.mockResolvedValue(paymentRow());

    const { notifyPaymentSucceeded } =
      await import("@/modules/notifications/notification-events.js");

    await notifyPaymentSucceeded({
      market: "UK",
      paymentId: "payment-1",
      amountMinor: 500,
      remainingBalanceMinor: 799,
      eventId: "evt-paid",
    });

    expect(dbMocks.paymentFindFirst).toHaveBeenCalledWith({
      where: {
        id: "payment-1",
        order: { market: "UK" },
      },
      include: expect.any(Object),
    });
    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "customer@example.com",
        templateKey: "payment.succeeded",
        subject: "Payment received",
        idempotencyKey:
          "payment.succeeded:payment-1:evt-paid:email:customer@example.com",
        orderId: "order-1",
      }),
    );
    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining("Remaining balance: £7.99"),
      }),
    );
  });

  it("sends payment failed emails with failure context", async () => {
    dbMocks.paymentFindFirst.mockResolvedValue(paymentRow());

    const { notifyPaymentFailed } =
      await import("@/modules/notifications/notification-events.js");

    await notifyPaymentFailed({
      market: "UK",
      paymentId: "payment-1",
      amountMinor: 1299,
      eventId: "evt-failed",
      failureMessage: "Card declined",
    });

    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        templateKey: "payment.failed",
        subject: "Payment failed",
        idempotencyKey:
          "payment.failed:payment-1:evt-failed:email:customer@example.com",
        text: expect.stringContaining("Payment failed: Card declined"),
      }),
    );
  });

  it("sends refund created and completed emails", async () => {
    dbMocks.refundFindFirst.mockResolvedValue(refundRow());

    const { notifyRefundCreated, notifyRefundStatusChanged } =
      await import("@/modules/notifications/notification-events.js");

    await notifyRefundCreated({
      market: "UK",
      refundId: "refund-1",
      eventId: "refund-request",
    });
    await notifyRefundStatusChanged({
      market: "UK",
      refundId: "refund-1",
      status: "completed",
      eventId: "evt-refunded",
    });

    expect(notificationMocks.sendEmailNotification).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        templateKey: "refund.created",
        subject: "Refund requested",
        idempotencyKey: "refund.created:refund-1:email:customer@example.com",
      }),
    );
    expect(notificationMocks.sendEmailNotification).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        templateKey: "refund.completed",
        subject: "Your refund has been completed",
        idempotencyKey: "refund.completed:refund-1:email:customer@example.com",
      }),
    );
  });

  it("skips pending refund status emails", async () => {
    const { notifyRefundStatusChanged } =
      await import("@/modules/notifications/notification-events.js");

    await notifyRefundStatusChanged({
      market: "UK",
      refundId: "refund-1",
      status: "pending",
    });

    expect(dbMocks.refundFindFirst).not.toHaveBeenCalled();
    expect(notificationMocks.sendEmailNotification).not.toHaveBeenCalled();
  });

  it("sends gift card issued emails to recipients", async () => {
    dbMocks.giftCardFindFirst.mockResolvedValue(giftCardRow());

    const { notifyGiftCardIssued } =
      await import("@/modules/notifications/notification-events.js");

    await notifyGiftCardIssued({ market: "UK", giftCardId: "gift-card-1" });

    expect(dbMocks.giftCardFindFirst).toHaveBeenCalledWith({
      where: {
        id: "gift-card-1",
        market: "UK",
        deletedAt: null,
      },
      include: expect.any(Object),
    });
    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "recipient@example.com",
        templateKey: "gift_card.issued",
        subject: "You've received a Daddy's Kitchen gift card",
        idempotencyKey:
          "gift_card.issued:gift-card-1:issued:email:recipient@example.com",
        text: expect.stringContaining("Gift card code: GC-UK-123"),
      }),
    );
  });

  it("sends gift card redeemed and exhausted emails", async () => {
    dbMocks.giftCardFindFirst.mockResolvedValue(giftCardRow());

    const { notifyGiftCardRedeemed } =
      await import("@/modules/notifications/notification-events.js");

    await notifyGiftCardRedeemed({
      market: "UK",
      giftCardId: "gift-card-1",
      orderId: "order-1",
      amountMinor: 1299,
      balanceAfterMinor: 0,
    });

    expect(notificationMocks.sendEmailNotification).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        templateKey: "gift_card.redeemed",
        subject: "Your gift card was used",
        idempotencyKey:
          "gift_card.redeemed:gift-card-1:order-1:email:recipient@example.com",
        text: expect.stringContaining("Amount used: £12.99"),
      }),
    );
    expect(notificationMocks.sendEmailNotification).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        templateKey: "gift_card.exhausted",
        subject: "Your gift card balance is now zero",
        idempotencyKey:
          "gift_card.exhausted:gift-card-1:order-1:email:recipient@example.com",
        text: expect.stringContaining("Remaining balance: £0.00"),
      }),
    );
  });

  it("skips gift card emails without recipient email", async () => {
    dbMocks.giftCardFindFirst.mockResolvedValue({
      ...giftCardRow(),
      recipientEmail: null,
    });

    const { notifyGiftCardIssued } =
      await import("@/modules/notifications/notification-events.js");

    await notifyGiftCardIssued({ market: "UK", giftCardId: "gift-card-1" });

    expect(notificationMocks.sendEmailNotification).not.toHaveBeenCalled();
  });

  it("sends staff role assigned and changed emails", async () => {
    dbMocks.userMembershipFindFirst.mockResolvedValue(staffMembershipRow());

    const { notifyStaffRoleAssigned, notifyStaffRoleChanged } = await import(
      "@/modules/notifications/notification-events.js"
    );

    await notifyStaffRoleAssigned({ market: "UK", membershipId: "membership-1" });
    await notifyStaffRoleChanged({ market: "UK", membershipId: "membership-1" });

    expect(dbMocks.userMembershipFindFirst).toHaveBeenCalledWith({
      where: {
        id: "membership-1",
        outlet: { market: "UK" },
        deletedAt: null,
      },
      include: expect.any(Object),
    });
    expect(notificationMocks.sendEmailNotification).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        to: "staff@example.com",
        templateKey: "staff.role_assigned",
        subject: "You've been assigned a staff role",
        idempotencyKey:
          "staff.role_assigned:membership-1:2026-06-01T10:00:00.000Z:email:staff@example.com",
        userId: "staff-user-1",
      }),
    );
    expect(notificationMocks.sendEmailNotification).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        templateKey: "staff.role_changed",
        subject: "Your staff role has changed",
      }),
    );
  });

  it("sends staff deactivated and admin access granted emails", async () => {
    dbMocks.userMembershipFindFirst.mockResolvedValue(staffMembershipRow());

    const { notifyStaffRoleDeactivated, notifyAdminAccessGranted } = await import(
      "@/modules/notifications/notification-events.js"
    );

    await notifyStaffRoleDeactivated({
      market: "UK",
      membershipId: "membership-1",
    });
    await notifyAdminAccessGranted({
      market: "UK",
      membershipId: "membership-1",
    });

    expect(notificationMocks.sendEmailNotification).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        templateKey: "staff.role_deactivated",
        subject: "Your staff role has been deactivated",
      }),
    );
    expect(notificationMocks.sendEmailNotification).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        templateKey: "admin.access_granted",
        subject: "You've been granted outlet admin access",
      }),
    );
  });

  it("skips staff emails without a user email", async () => {
    dbMocks.userMembershipFindFirst.mockResolvedValue({
      ...staffMembershipRow(),
      user: {
        ...staffMembershipRow().user,
        email: "",
      },
    });

    const { notifyStaffRoleAssigned } = await import(
      "@/modules/notifications/notification-events.js"
    );

    await notifyStaffRoleAssigned({ market: "UK", membershipId: "membership-1" });

    expect(notificationMocks.sendEmailNotification).not.toHaveBeenCalled();
  });

  it("routes email verification OTP to the verification template", async () => {
    dbMocks.userFindFirst.mockResolvedValue({ id: "user-9" });

    const { notifyAuthOtp } = await import(
      "@/modules/notifications/notification-events.js"
    );

    await notifyAuthOtp({
      email: "verify@example.com",
      otp: "123456",
      type: "email-verification",
    });

    expect(dbMocks.userFindFirst).toHaveBeenCalledWith({
      where: { email: "verify@example.com" },
      select: { id: true },
    });
    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledTimes(1);

    const call = notificationMocks.sendEmailNotification.mock.calls[0]![0];
    expect(call).toMatchObject({
      to: "verify@example.com",
      templateKey: "auth.verification_otp",
      subject: "Verify your email address",
      userId: "user-9",
    });
    expect(call.idempotencyKey).toBeUndefined();
    expect(call.text).toContain("Code: 123456");
    expect(call.text).toContain("expires in 5 minutes");
    // HTML now renders the OTP inside a branded code block rather than a
    // "Code: <otp>" line, so assert on the code value itself.
    expect(call.html).toContain("123456");
  });

  it("routes password reset OTP to the reset template", async () => {
    dbMocks.userFindFirst.mockResolvedValue(null);

    const { notifyAuthOtp } = await import(
      "@/modules/notifications/notification-events.js"
    );

    await notifyAuthOtp({
      email: "reset@example.com",
      otp: "654321",
      type: "forget-password",
    });

    const call = notificationMocks.sendEmailNotification.mock.calls[0]![0];
    expect(call).toMatchObject({
      to: "reset@example.com",
      templateKey: "auth.password_reset_otp",
      subject: "Reset your password",
      userId: null,
    });
    expect(call.idempotencyKey).toBeUndefined();
    expect(call.text).toContain("Code: 654321");
  });

  it("does not dedupe auth OTP sends", async () => {
    dbMocks.userFindFirst.mockResolvedValue(null);

    const { notifyAuthOtp } = await import(
      "@/modules/notifications/notification-events.js"
    );

    await notifyAuthOtp({
      email: "verify@example.com",
      otp: "111111",
      type: "email-verification",
    });
    await notifyAuthOtp({
      email: "verify@example.com",
      otp: "222222",
      type: "email-verification",
    });

    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledTimes(2);
    expect(
      notificationMocks.sendEmailNotification.mock.calls.every(
        ([input]) => input.idempotencyKey === undefined,
      ),
    ).toBe(true);
  });

  it("ignores auth OTP types that are not wired", async () => {
    const { notifyAuthOtp } = await import(
      "@/modules/notifications/notification-events.js"
    );

    await notifyAuthOtp({
      email: "user@example.com",
      otp: "999999",
      type: "sign-in",
    });

    expect(dbMocks.userFindFirst).not.toHaveBeenCalled();
    expect(notificationMocks.sendEmailNotification).not.toHaveBeenCalled();
  });

  it("does not throw when an auth OTP send fails", async () => {
    dbMocks.userFindFirst.mockResolvedValue(null);
    notificationMocks.sendEmailNotification.mockRejectedValue(
      new Error("SMTP down"),
    );

    const { notifyAuthOtp } = await import(
      "@/modules/notifications/notification-events.js"
    );

    await expect(
      notifyAuthOtp({
        email: "verify@example.com",
        otp: "123456",
        type: "email-verification",
      }),
    ).resolves.toBeUndefined();

    expect(
      notificationMocks.logNotificationWorkflowFailed,
    ).toHaveBeenCalledWith(
      expect.objectContaining({ templateKey: "auth.verification_otp" }),
      expect.any(Error),
    );
  });

  it("sends a welcome email keyed on the user id on account creation", async () => {
    configMocks.readEnv.mockReturnValue({
      PUBLIC_APP_URL: "https://app.example.com",
    });

    const { notifyWelcomeEmail } = await import(
      "@/modules/notifications/notification-events.js"
    );

    await notifyWelcomeEmail({
      userId: "user-42",
      email: "new@example.com",
      name: "Amina Khan",
    });

    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledTimes(1);

    const call = notificationMocks.sendEmailNotification.mock.calls[0]![0];
    expect(call).toMatchObject({
      to: "new@example.com",
      templateKey: "auth.welcome",
      subject: "Welcome to Daddy's Kitchen!",
      idempotencyKey: "auth.welcome:user-42",
      userId: "user-42",
    });
    expect(call.text).toContain("Hi Amina Khan,");
    expect(call.text).toContain("Welcome to Daddy's Kitchen!");
    expect(call.text).toContain("https://app.example.com");
  });

  it("greets a nameless account and omits the app link when unset", async () => {
    configMocks.readEnv.mockReturnValue({});

    const { notifyWelcomeEmail } = await import(
      "@/modules/notifications/notification-events.js"
    );

    await notifyWelcomeEmail({
      userId: "user-43",
      email: "anon@example.com",
      name: null,
    });

    const call = notificationMocks.sendEmailNotification.mock.calls[0]![0];
    expect(call.text).toContain("Hi there,");
    expect(call.text).not.toContain("Start exploring:");
  });

  it("does not throw when the welcome email send fails", async () => {
    configMocks.readEnv.mockReturnValue({});
    notificationMocks.sendEmailNotification.mockRejectedValue(
      new Error("SMTP down"),
    );

    const { notifyWelcomeEmail } = await import(
      "@/modules/notifications/notification-events.js"
    );

    await expect(
      notifyWelcomeEmail({
        userId: "user-44",
        email: "new@example.com",
        name: "Sam",
      }),
    ).resolves.toBeUndefined();

    expect(
      notificationMocks.logNotificationWorkflowFailed,
    ).toHaveBeenCalledWith(
      expect.objectContaining({ templateKey: "auth.welcome" }),
      expect.any(Error),
    );
  });

  it("sends a customer email when staff reply to feedback", async () => {
    dbMocks.customerFeedbackFindFirst.mockResolvedValue({
      id: "feedback-1",
      rating: 4,
      reviewText: "Lovely food",
      brand: { name: "Grill" },
      outlet: { name: "Daddy's Kitchen" },
      order: {
        id: "order-1",
        publicId: "clorder123456",
        userId: "user-1",
        customerEmail: "customer@example.com",
        customerName: "Priya",
      },
      replies: [{ id: "reply-1", message: "Thanks for your review!" }],
    });

    const { notifyFeedbackReply } = await import(
      "@/modules/notifications/notification-events.js"
    );

    await notifyFeedbackReply({
      market: "UK",
      feedbackId: "feedback-1",
      replyId: "reply-1",
    });

    expect(dbMocks.customerFeedbackFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "feedback-1", order: { market: "UK" } },
      }),
    );
    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledTimes(1);
    expect(notificationMocks.sendEmailNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "customer@example.com",
        templateKey: "feedback.reply",
        idempotencyKey: "feedback.reply:reply-1:email:customer@example.com",
        userId: "user-1",
        orderId: "order-1",
      }),
    );
    const call = notificationMocks.sendEmailNotification.mock.calls[0]![0];
    expect(call.text).toContain("Thanks for your review!");
    expect(call.text).toContain(
      "View your order: https://uk.example.com/orders/clorder123456",
    );
  });
});

function orderRow() {
  return {
    id: "order-1",
    publicId: "clorder123456",
    userId: "user-1",
    customerEmail: "customer@example.com",
    customerName: "Priya",
    fulfillmentType: "pickup",
    scheduledFor: null,
    totalMinor: 1299,
    balanceDueMinor: 0,
    currencyCode: "GBP",
    outlet: {
      name: "Daddy's Kitchen Central",
    },
    payments: [
      {
        gateway: "stripe",
        status: "completed",
      },
    ],
  };
}

function paymentRow() {
  return {
    id: "payment-1",
    orderId: "order-1",
    amountMinor: 1299,
    currencyCode: "GBP",
    order: {
      ...orderRow(),
      outlet: {
        name: "Daddy's Kitchen Central",
      },
    },
  };
}

function refundRow() {
  return {
    id: "refund-1",
    orderId: "order-1",
    amountMinor: 500,
    gatewayReference: "refund-provider-ref",
    payment: {
      currencyCode: "GBP",
    },
    order: {
      ...orderRow(),
      outlet: {
        name: "Daddy's Kitchen Central",
      },
    },
  };
}

function giftCardRow() {
  return {
    id: "gift-card-1",
    code: "GC-UK-123",
    purchaserUserId: "user-1",
    recipientName: "Priya",
    recipientEmail: "recipient@example.com",
    initialBalanceMinor: 2500,
    currentBalanceMinor: 1201,
    currencyCode: "GBP",
    expiresAt: null,
    issuedAtOutlet: {
      name: "Daddy's Kitchen Central",
    },
  };
}

function staffMembershipRow() {
  return {
    id: "membership-1",
    userId: "staff-user-1",
    role: "kitchen_staff",
    updatedAt: new Date("2026-06-01T10:00:00.000Z"),
    user: {
      name: "Kitchen Staff",
      email: "staff@example.com",
    },
    outlet: {
      name: "Daddy's Kitchen Central",
    },
  };
}

function deliveryAssignmentRow() {
  return {
    id: "assignment-1",
    orderId: "order-1",
    partnerUserId: "driver-user-1",
    assignedAt: new Date("2026-06-01T10:00:00.000Z"),
    updatedAt: new Date("2026-06-01T10:00:00.000Z"),
    partnerUser: {
      name: "Delivery Driver",
      email: "driver@example.com",
    },
    order: {
      id: "order-1",
      publicId: "clorder123456",
      customerName: "Priya",
      deliveryRecipient: "Ajay Chandra Vaddi",
      addressLine1: "12 Baker Street",
      addressLine2: null,
      city: "London",
      postalCode: "NW1 6XE",
      totalMinor: 3419,
      balanceDueMinor: 3419,
      currencyCode: "GBP",
      outlet: {
        name: "Daddy's Kitchen Central",
        address: "22 Baker Street, London",
      },
    },
  };
}
