import { readEnv, resolveMarketRuntimeConfig } from "@repo/config";
import {
  Prisma,
  prisma,
  type DeliveryStatus,
  type Market,
  type MembershipRole,
  type OrderStatus,
  type RefundStatus,
} from "@repo/db";

import { logNotificationWorkflowFailed } from "@/modules/notifications/notification-logger.js";
import { sendEmailNotification } from "@/modules/notifications/notifications.service.js";
import {
  renderGiftCardExhaustedEmail,
  renderGiftCardIssuedEmail,
  renderGiftCardRedeemedEmail,
  type GiftCardEmailPayload,
} from "@/modules/notifications/templates/gift-card-email.js";
import {
  renderFeedbackReplyEmail,
  type FeedbackReplyEmailPayload,
} from "@/modules/notifications/templates/feedback-email.js";
import {
  renderOrderCancelledEmail,
  renderOrderPlacedEmail,
  renderOrderStatusEmail,
  renderPreorderCancelledEmail,
  type OrderEmailPayload,
} from "@/modules/notifications/templates/order-email.js";
import {
  renderPaymentFailedEmail,
  renderPaymentSucceededEmail,
  renderRefundCreatedEmail,
  renderRefundStatusEmail,
  type PaymentEmailPayload,
} from "@/modules/notifications/templates/payment-email.js";
import {
  renderAdminAccessGrantedEmail,
  renderStaffRoleAssignedEmail,
  renderStaffRoleChangedEmail,
  renderStaffRoleDeactivatedEmail,
  type StaffEmailPayload,
} from "@/modules/notifications/templates/staff-email.js";
import {
  renderDeliveryDriverAssignedEmail,
  renderDeliveryStatusEmail,
  type DeliveryDriverAssignedEmailPayload,
} from "@/modules/notifications/templates/delivery-email.js";
import {
  renderEmailVerificationOtpEmail,
  renderPasswordResetOtpEmail,
  renderWelcomeEmail,
} from "@/modules/notifications/templates/auth-email.js";

type NotifyOrderInput = {
  market: Market;
  orderId?: string;
  publicId?: string;
};

type NotifyPreorderCancelledInput = NotifyOrderInput & {
  reason?: string | null;
  refundStatus?: string | null;
};

type NotifyOrderStatusChangedInput = NotifyOrderInput & {
  previousStatus: OrderStatus;
  nextStatus: OrderStatus;
  cancellationReason?: string | null;
  /** Minor units queued for refund on cancellation (0/absent = not charged). */
  refundEligibleMinor?: number | null;
};

type NotifyDeliveryStatusChangedInput = NotifyOrderInput & {
  status: DeliveryStatus;
};

type NotifyDeliveryDriverAssignedInput = NotifyOrderInput & {
  partnerUserId: string;
};

type NotifyPaymentInput = {
  market: Market;
  paymentId: string;
  amountMinor?: number | null;
  remainingBalanceMinor?: number | null;
  eventId?: string | null;
  failureMessage?: string | null;
};

type NotifyRefundInput = {
  market: Market;
  refundId: string;
  eventId?: string | null;
};

type NotifyRefundStatusChangedInput = NotifyRefundInput & {
  status: RefundStatus;
};

type NotifyGiftCardIssuedInput = {
  market: Market;
  giftCardId: string;
};

type NotifyGiftCardRedeemedInput = {
  market: Market;
  giftCardId: string;
  orderId: string;
  amountMinor: number;
  balanceAfterMinor: number;
};

type NotifyStaffRoleInput = {
  market: Market;
  membershipId: string;
};

type NotifyFeedbackReplyInput = {
  market: Market;
  feedbackId: string;
  replyId: string;
};

type AuthOtpType =
  | "sign-in"
  | "email-verification"
  | "forget-password"
  | "change-email";

type NotifyAuthOtpInput = {
  email: string;
  otp: string;
  type: AuthOtpType;
};

type NotifyWelcomeInput = {
  userId: string;
  email: string;
  name: string | null;
};

// Must match `expiresIn` (seconds) configured on the emailOTP plugin in
// apps/api/src/lib/auth.ts.
const AUTH_OTP_EXPIRES_IN_MINUTES = 5;

const authOtpTemplate: Partial<
  Record<
    AuthOtpType,
    { templateKey: string; render: typeof renderEmailVerificationOtpEmail }
  >
> = {
  "email-verification": {
    templateKey: "auth.verification_otp",
    render: renderEmailVerificationOtpEmail,
  },
  "forget-password": {
    templateKey: "auth.password_reset_otp",
    render: renderPasswordResetOtpEmail,
  },
};

const customerFacingTemplateByStatus: Partial<Record<OrderStatus, string>> = {
  confirmed: "order.accepted",
  cancelled: "order.cancelled",
  preparing: "order.preparing",
  ready: "order.ready_for_pickup",
  collected: "order.collected",
  completed: "order.completed",
};

const deliveryTemplateByStatus: Partial<Record<DeliveryStatus, string>> = {
  assigned: "delivery.assigned",
  picked_up: "delivery.en_route",
  en_route: "delivery.en_route",
  delivered: "delivery.delivered",
  failed: "delivery.failed",
};

const orderNotificationInclude = {
  outlet: { select: { name: true } },
  payments: { orderBy: { createdAt: "asc" as const }, take: 1 },
} as const;

type OrderNotificationRow = NonNullable<
  Awaited<ReturnType<typeof loadOrderForNotification>>
>;

type PaymentNotificationRow = NonNullable<
  Awaited<ReturnType<typeof loadPaymentForNotification>>
>;

type RefundNotificationRow = NonNullable<
  Awaited<ReturnType<typeof loadRefundForNotification>>
>;

type GiftCardNotificationRow = NonNullable<
  Awaited<ReturnType<typeof loadGiftCardForNotification>>
>;

type StaffMembershipNotificationRow = NonNullable<
  Awaited<ReturnType<typeof loadStaffMembershipForNotification>>
>;

type DeliveryAssignmentNotificationRow = NonNullable<
  Awaited<ReturnType<typeof loadDeliveryAssignmentForNotification>>
>;

type FeedbackReplyNotificationPayload = {
  feedback: {
    rating: number;
    reviewText: string | null;
    brand: { name: string };
    outlet: { name: string };
    order: { publicId: string; customerName: string };
  };
  reply: { message: string };
};

export async function notifyOrderPlaced(input: NotifyOrderInput) {
  await sendOrderNotification(input, "order.placed", async (payload) =>
    renderOrderPlacedEmail(payload),
  );
}

export async function notifyPreorderCancelled(
  input: NotifyPreorderCancelledInput,
) {
  await sendOrderNotification(
    input,
    "order.preorder_cancelled",
    async (payload) =>
      renderPreorderCancelledEmail({
        ...payload,
        cancellationReason: input.reason ?? null,
        refundStatus: input.refundStatus ?? null,
      }),
  );
}

export async function notifyOrderStatusChanged(
  input: NotifyOrderStatusChangedInput,
) {
  if (input.previousStatus === input.nextStatus) {
    return;
  }

  const templateKey = customerFacingTemplateByStatus[input.nextStatus];

  if (!templateKey) {
    return;
  }

  await sendOrderNotification(input, templateKey, async (payload) => {
    if (input.nextStatus !== "cancelled") {
      return renderOrderStatusEmail(input.nextStatus, payload);
    }

    const runtime = resolveMarketRuntimeConfig(input.market, readEnv());
    const refundAmount =
      input.refundEligibleMinor && input.refundEligibleMinor > 0
        ? formatMoney(
            input.refundEligibleMinor,
            payload.currencyCode,
            runtime.locale,
          )
        : null;

    return renderOrderCancelledEmail({
      ...payload,
      cancellationReason: input.cancellationReason ?? null,
      refundAmount,
    });
  });
}

export async function notifyDeliveryStatusChanged(
  input: NotifyDeliveryStatusChangedInput,
) {
  const templateKey = deliveryTemplateByStatus[input.status];

  if (!templateKey) {
    return;
  }

  await sendOrderNotification(input, templateKey, async (payload) =>
    renderDeliveryStatusEmail(input.status, payload),
  );
}

export async function notifyDeliveryDriverAssigned(
  input: NotifyDeliveryDriverAssignedInput,
) {
  await sendDeliveryDriverNotification(
    input,
    "delivery.driver_assigned",
    async (payload) => renderDeliveryDriverAssignedEmail(payload),
  );
}

export async function notifyPaymentSucceeded(input: NotifyPaymentInput) {
  await sendPaymentNotification(
    input,
    "payment.succeeded",
    async (payload) => renderPaymentSucceededEmail(payload),
  );
}

export async function notifyPaymentFailed(input: NotifyPaymentInput) {
  await sendPaymentNotification(
    input,
    "payment.failed",
    async (payload) =>
      renderPaymentFailedEmail({
        ...payload,
        failureMessage: input.failureMessage ?? null,
      }),
  );
}

export async function notifyRefundCreated(input: NotifyRefundInput) {
  await sendRefundNotification(input, "refund.created", async (payload) =>
    renderRefundCreatedEmail(payload),
  );
}

export async function notifyRefundStatusChanged(
  input: NotifyRefundStatusChangedInput,
) {
  if (input.status === "pending") {
    return;
  }

  const templateKey = `refund.${input.status}`;

  await sendRefundNotification(input, templateKey, async (payload) =>
    renderRefundStatusEmail(input.status, payload),
  );
}

export async function notifyGiftCardIssued(input: NotifyGiftCardIssuedInput) {
  await sendGiftCardNotification(input, "gift_card.issued", async (payload) =>
    renderGiftCardIssuedEmail(payload),
  );
}

export async function notifyGiftCardRedeemed(
  input: NotifyGiftCardRedeemedInput,
) {
  await sendGiftCardNotification(
    input,
    "gift_card.redeemed",
    async (payload) => renderGiftCardRedeemedEmail(payload),
  );

  if (input.balanceAfterMinor !== 0) {
    return;
  }

  await sendGiftCardNotification(
    input,
    "gift_card.exhausted",
    async (payload) => renderGiftCardExhaustedEmail(payload),
  );
}

export async function notifyStaffRoleAssigned(input: NotifyStaffRoleInput) {
  await sendStaffNotification(input, "staff.role_assigned", async (payload) =>
    renderStaffRoleAssignedEmail(payload),
  );
}

export async function notifyStaffRoleChanged(input: NotifyStaffRoleInput) {
  await sendStaffNotification(input, "staff.role_changed", async (payload) =>
    renderStaffRoleChangedEmail(payload),
  );
}

export async function notifyStaffRoleDeactivated(input: NotifyStaffRoleInput) {
  await sendStaffNotification(
    input,
    "staff.role_deactivated",
    async (payload) => renderStaffRoleDeactivatedEmail(payload),
  );
}

export async function notifyAdminAccessGranted(input: NotifyStaffRoleInput) {
  await sendStaffNotification(input, "admin.access_granted", async (payload) =>
    renderAdminAccessGrantedEmail(payload),
  );
}

export async function notifyFeedbackReply(input: NotifyFeedbackReplyInput) {
  const templateKey = "feedback.reply";

  try {
    const feedback = await prisma.customerFeedback.findFirst({
      where: { id: input.feedbackId, order: { market: input.market } },
      include: {
        brand: { select: { name: true } },
        outlet: { select: { name: true } },
        order: {
          select: {
            id: true,
            publicId: true,
            userId: true,
            customerEmail: true,
            customerName: true,
          },
        },
        replies: {
          where: { id: input.replyId },
          select: { id: true, message: true },
          take: 1,
        },
      },
    });

    const reply = feedback?.replies[0];
    if (!feedback?.order.customerEmail || !reply) {
      return;
    }

    const payload = toFeedbackReplyEmailPayload(input.market, templateKey, {
      feedback,
      reply,
    });
    const rendered = renderFeedbackReplyEmail(payload);

    await sendEmailNotification({
      to: feedback.order.customerEmail,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      templateKey,
      idempotencyKey: `${templateKey}:${reply.id}:email:${feedback.order.customerEmail}`,
      userId: feedback.order.userId,
      orderId: feedback.order.id,
      payload: payload as unknown as Prisma.InputJsonObject,
    });
  } catch (error) {
    logNotificationWorkflowFailed(
      { templateKey, idempotencyKey: input.replyId },
      error,
    );
  }
}

// Auth OTP sends are intentionally NOT idempotency-deduped: each resend is a
// distinct send and Better Auth owns OTP generation/expiry/rate limiting. We
// only record a Notification row per send. Better Auth's contract is
// fire-and-forget, so failures are logged but never surfaced to the route.
export async function notifyAuthOtp(input: NotifyAuthOtpInput) {
  const template = authOtpTemplate[input.type];

  if (!template) {
    return;
  }

  try {
    const rendered = template.render({
      templateKey: template.templateKey,
      otp: input.otp,
      expiresInMinutes: AUTH_OTP_EXPIRES_IN_MINUTES,
    });

    const user = await prisma.user.findFirst({
      where: { email: input.email },
      select: { id: true },
    });

    await sendEmailNotification({
      to: input.email,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      templateKey: template.templateKey,
      userId: user?.id ?? null,
    });
  } catch (error) {
    logNotificationWorkflowFailed(
      {
        templateKey: template.templateKey,
        idempotencyKey: null,
      },
      error,
    );
  }
}

// Sent once when a customer account is first created (Better Auth
// `databaseHooks.user.create.after`). Keyed on the user id so a retried hook
// never sends a second welcome. Failures are logged, never surfaced, so a mail
// hiccup can't fail account creation.
export async function notifyWelcomeEmail(input: NotifyWelcomeInput) {
  const templateKey = "auth.welcome";

  try {
    const env = readEnv();
    const rendered = renderWelcomeEmail({
      templateKey,
      name: input.name,
      appUrl: env.PUBLIC_APP_URL ?? null,
    });

    await sendEmailNotification({
      to: input.email,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      templateKey,
      idempotencyKey: `${templateKey}:${input.userId}`,
      userId: input.userId,
    });
  } catch (error) {
    logNotificationWorkflowFailed(
      { templateKey, idempotencyKey: input.userId },
      error,
    );
  }
}

async function sendOrderNotification(
  input: NotifyOrderInput,
  templateKey: string,
  render: (
    payload: OrderEmailPayload,
  ) =>
    | ReturnType<typeof renderOrderPlacedEmail>
    | null
    | Promise<ReturnType<typeof renderOrderPlacedEmail> | null>,
) {
  try {
    const order = await loadOrderForNotification(input);

    if (!order?.customerEmail) {
      return;
    }

    const payload = toOrderEmailPayload(input.market, templateKey, order);
    const rendered = await render(payload);

    if (!rendered) {
      return;
    }

    await sendEmailNotification({
      to: order.customerEmail,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      templateKey,
      idempotencyKey: `${templateKey}:${order.id}:email:${order.customerEmail}`,
      userId: order.userId,
      orderId: order.id,
      payload: payload as unknown as Prisma.InputJsonObject,
    });
  } catch (error) {
    logNotificationWorkflowFailed(
      {
        templateKey,
        idempotencyKey: input.orderId ?? input.publicId ?? null,
      },
      error,
    );
  }
}

async function loadOrderForNotification(input: NotifyOrderInput) {
  return prisma.order.findFirst({
    where: {
      market: input.market,
      id: input.orderId,
      publicId: input.publicId,
    },
    include: orderNotificationInclude,
  });
}

async function sendPaymentNotification(
  input: NotifyPaymentInput,
  templateKey: string,
  render: (
    payload: PaymentEmailPayload,
  ) =>
    | ReturnType<typeof renderPaymentSucceededEmail>
    | null
    | Promise<ReturnType<typeof renderPaymentSucceededEmail> | null>,
) {
  try {
    const payment = await loadPaymentForNotification(input);

    if (!payment?.order.customerEmail) {
      return;
    }

    const payload = toPaymentEmailPayload(input.market, templateKey, payment, {
      amountMinor: input.amountMinor ?? payment.amountMinor,
      remainingBalanceMinor: input.remainingBalanceMinor,
    });
    const rendered = await render(payload);

    if (!rendered) {
      return;
    }

    await sendEmailNotification({
      to: payment.order.customerEmail,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      templateKey,
      idempotencyKey: `${templateKey}:${payment.id}:${input.eventId ?? "state"}:email:${payment.order.customerEmail}`,
      userId: payment.order.userId,
      orderId: payment.orderId,
      payload: payload as unknown as Prisma.InputJsonObject,
    });
  } catch (error) {
    logNotificationWorkflowFailed(
      {
        templateKey,
        idempotencyKey: input.eventId ?? input.paymentId,
      },
      error,
    );
  }
}

async function sendRefundNotification(
  input: NotifyRefundInput,
  templateKey: string,
  render: (
    payload: PaymentEmailPayload,
  ) =>
    | ReturnType<typeof renderPaymentSucceededEmail>
    | null
    | Promise<ReturnType<typeof renderPaymentSucceededEmail> | null>,
) {
  try {
    const refund = await loadRefundForNotification(input);

    if (!refund?.order.customerEmail) {
      return;
    }

    const payload = toRefundEmailPayload(input.market, templateKey, refund);
    const rendered = await render(payload);

    if (!rendered) {
      return;
    }

    await sendEmailNotification({
      to: refund.order.customerEmail,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      templateKey,
      // Deliberately excludes eventId: the same refund state can be reported by
      // both the synchronous gateway result and a webhook with differing event
      // references. Keying on refund id + template guarantees one email per
      // refund per state regardless of which source arrives first.
      idempotencyKey: `${templateKey}:${refund.id}:email:${refund.order.customerEmail}`,
      userId: refund.order.userId,
      orderId: refund.orderId,
      payload: payload as unknown as Prisma.InputJsonObject,
    });
  } catch (error) {
    logNotificationWorkflowFailed(
      {
        templateKey,
        idempotencyKey: input.eventId ?? input.refundId,
      },
      error,
    );
  }
}

async function loadPaymentForNotification(input: NotifyPaymentInput) {
  return prisma.payment.findFirst({
    where: {
      id: input.paymentId,
      order: { market: input.market },
    },
    include: {
      order: {
        include: {
          outlet: { select: { name: true } },
        },
      },
    },
  });
}

async function loadRefundForNotification(input: NotifyRefundInput) {
  return prisma.refund.findFirst({
    where: {
      id: input.refundId,
      order: { market: input.market },
    },
    include: {
      payment: true,
      order: {
        include: {
          outlet: { select: { name: true } },
        },
      },
    },
  });
}

async function sendGiftCardNotification(
  input: NotifyGiftCardIssuedInput | NotifyGiftCardRedeemedInput,
  templateKey: string,
  render: (
    payload: GiftCardEmailPayload,
  ) =>
    | ReturnType<typeof renderGiftCardIssuedEmail>
    | null
    | Promise<ReturnType<typeof renderGiftCardIssuedEmail> | null>,
) {
  try {
    const giftCard = await loadGiftCardForNotification(input);

    if (!giftCard?.recipientEmail) {
      return;
    }

    const payload = toGiftCardEmailPayload(input.market, templateKey, giftCard, input);
    const rendered = await render(payload);

    if (!rendered) {
      return;
    }

    await sendEmailNotification({
      to: giftCard.recipientEmail,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      templateKey,
      idempotencyKey: giftCardIdempotencyKey(templateKey, giftCard, input),
      userId: giftCard.recipientUserId ?? giftCard.purchaserUserId,
      payload: payload as unknown as Prisma.InputJsonObject,
    });
  } catch (error) {
    logNotificationWorkflowFailed(
      {
        templateKey,
        idempotencyKey: input.giftCardId,
      },
      error,
    );
  }
}

async function loadGiftCardForNotification(input: NotifyGiftCardIssuedInput) {
  return prisma.giftCard.findFirst({
    where: {
      id: input.giftCardId,
      market: input.market,
      deletedAt: null,
    },
    include: {
      issuedAtOutlet: { select: { name: true } },
    },
  });
}

async function sendStaffNotification(
  input: NotifyStaffRoleInput,
  templateKey: string,
  render: (
    payload: StaffEmailPayload,
  ) =>
    | ReturnType<typeof renderStaffRoleAssignedEmail>
    | null
    | Promise<ReturnType<typeof renderStaffRoleAssignedEmail> | null>,
) {
  try {
    const membership = await loadStaffMembershipForNotification(input);

    if (!membership?.user.email) {
      return;
    }

    const payload = toStaffEmailPayload(input.market, templateKey, membership);
    const rendered = await render(payload);

    if (!rendered) {
      return;
    }

    await sendEmailNotification({
      to: membership.user.email,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      templateKey,
      idempotencyKey: `${templateKey}:${membership.id}:${membership.updatedAt.toISOString()}:email:${membership.user.email}`,
      userId: membership.userId,
      payload: payload as unknown as Prisma.InputJsonObject,
    });
  } catch (error) {
    logNotificationWorkflowFailed(
      {
        templateKey,
        idempotencyKey: input.membershipId,
      },
      error,
    );
  }
}

async function sendDeliveryDriverNotification(
  input: NotifyDeliveryDriverAssignedInput,
  templateKey: string,
  render: (
    payload: DeliveryDriverAssignedEmailPayload,
  ) =>
    | ReturnType<typeof renderDeliveryDriverAssignedEmail>
    | null
    | Promise<ReturnType<typeof renderDeliveryDriverAssignedEmail> | null>,
) {
  try {
    const assignment = await loadDeliveryAssignmentForNotification(input);

    if (!assignment?.partnerUser?.email) {
      return;
    }

    const payload = toDeliveryDriverAssignedEmailPayload(
      input.market,
      templateKey,
      assignment,
    );
    const rendered = await render(payload);

    if (!rendered) {
      return;
    }

    await sendEmailNotification({
      to: assignment.partnerUser.email,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      templateKey,
      idempotencyKey: `${templateKey}:${assignment.id}:${assignment.assignedAt?.toISOString() ?? assignment.updatedAt.toISOString()}:email:${assignment.partnerUser.email}`,
      userId: assignment.partnerUserId,
      orderId: assignment.orderId,
      payload: payload as unknown as Prisma.InputJsonObject,
    });
  } catch (error) {
    logNotificationWorkflowFailed(
      {
        templateKey,
        idempotencyKey: `${input.orderId ?? input.publicId ?? "order"}:${input.partnerUserId}`,
      },
      error,
    );
  }
}

async function loadStaffMembershipForNotification(input: NotifyStaffRoleInput) {
  return prisma.userMembership.findFirst({
    where: {
      id: input.membershipId,
      outlet: { market: input.market },
      deletedAt: null,
    },
    include: {
      user: { select: { name: true, email: true } },
      outlet: { select: { name: true } },
    },
  });
}

async function loadDeliveryAssignmentForNotification(
  input: NotifyDeliveryDriverAssignedInput,
) {
  return prisma.deliveryAssignment.findFirst({
    where: {
      partnerUserId: input.partnerUserId,
      order: {
        market: input.market,
        id: input.orderId,
        publicId: input.publicId,
      },
    },
    include: {
      partnerUser: { select: { name: true, email: true } },
      order: {
        select: {
          id: true,
          publicId: true,
          customerName: true,
          deliveryRecipient: true,
          addressLine1: true,
          addressLine2: true,
          city: true,
          postalCode: true,
          totalMinor: true,
          balanceDueMinor: true,
          currencyCode: true,
          outlet: { select: { name: true, address: true } },
        },
      },
    },
  });
}

function toOrderEmailPayload(
  market: Market,
  templateKey: string,
  order: OrderNotificationRow,
): OrderEmailPayload {
  const env = readEnv();
  const runtime = resolveMarketRuntimeConfig(market, env);

  return {
    templateKey,
    orderReference: displayReference(order.publicId),
    customerName: order.customerName,
    outletName: order.outlet.name,
    fulfillmentType: label(order.fulfillmentType),
    scheduledFor: order.scheduledFor
      ? formatDateTime(order.scheduledFor, runtime.locale, runtime.timezone)
      : null,
    total: formatMoney(order.totalMinor, order.currencyCode, runtime.locale),
    currencyCode: order.currencyCode,
    paymentStatus: paymentStatusLabel(order),
    trackingUrl: `${runtime.publicUrl}/orders/${order.publicId}`,
  };
}

function toPaymentEmailPayload(
  market: Market,
  templateKey: string,
  payment: PaymentNotificationRow,
  amounts: { amountMinor: number; remainingBalanceMinor?: number | null },
): PaymentEmailPayload {
  const env = readEnv();
  const runtime = resolveMarketRuntimeConfig(market, env);

  return {
    templateKey,
    orderReference: displayReference(payment.order.publicId),
    customerName: payment.order.customerName,
    outletName: payment.order.outlet.name,
    amount: formatMoney(
      amounts.amountMinor,
      payment.currencyCode,
      runtime.locale,
    ),
    remainingBalance:
      amounts.remainingBalanceMinor === undefined ||
      amounts.remainingBalanceMinor === null
        ? null
        : formatMoney(
            amounts.remainingBalanceMinor,
            payment.currencyCode,
            runtime.locale,
          ),
    trackingUrl: `${runtime.publicUrl}/orders/${payment.order.publicId}`,
  };
}

function toRefundEmailPayload(
  market: Market,
  templateKey: string,
  refund: RefundNotificationRow,
): PaymentEmailPayload {
  const env = readEnv();
  const runtime = resolveMarketRuntimeConfig(market, env);

  return {
    templateKey,
    orderReference: displayReference(refund.order.publicId),
    customerName: refund.order.customerName,
    outletName: refund.order.outlet.name,
    amount: formatMoney(
      refund.amountMinor,
      refund.payment.currencyCode,
      runtime.locale,
    ),
    remainingBalance: null,
    trackingUrl: `${runtime.publicUrl}/orders/${refund.order.publicId}`,
  };
}

function toGiftCardEmailPayload(
  market: Market,
  templateKey: string,
  giftCard: GiftCardNotificationRow,
  input: NotifyGiftCardIssuedInput | NotifyGiftCardRedeemedInput,
): GiftCardEmailPayload {
  const env = readEnv();
  const runtime = resolveMarketRuntimeConfig(market, env);
  const redemption = "amountMinor" in input ? input : null;

  return {
    templateKey,
    recipientName: giftCard.recipientName ?? "there",
    code: redemption ? null : giftCard.code,
    value: redemption
      ? null
      : formatMoney(
          giftCard.initialBalanceMinor,
          giftCard.currencyCode,
          runtime.locale,
        ),
    amount: redemption
      ? formatMoney(redemption.amountMinor, giftCard.currencyCode, runtime.locale)
      : null,
    balance: redemption
      ? formatMoney(
          redemption.balanceAfterMinor,
          giftCard.currencyCode,
          runtime.locale,
        )
      : null,
    outletName: giftCard.issuedAtOutlet?.name ?? null,
    expiresAt: giftCard.expiresAt
      ? formatDateTime(giftCard.expiresAt, runtime.locale, runtime.timezone)
      : null,
  };
}

function giftCardIdempotencyKey(
  templateKey: string,
  giftCard: GiftCardNotificationRow,
  input: NotifyGiftCardIssuedInput | NotifyGiftCardRedeemedInput,
) {
  const eventId = "orderId" in input ? input.orderId : "issued";

  return `${templateKey}:${giftCard.id}:${eventId}:email:${giftCard.recipientEmail}`;
}

function toStaffEmailPayload(
  market: Market,
  templateKey: string,
  membership: StaffMembershipNotificationRow,
): StaffEmailPayload {
  return {
    templateKey,
    userName: membership.user.name,
    role: membership.role as MembershipRole,
    outletName: membership.outlet?.name ?? null,
    market,
  };
}

function toDeliveryDriverAssignedEmailPayload(
  market: Market,
  templateKey: string,
  assignment: DeliveryAssignmentNotificationRow,
): DeliveryDriverAssignedEmailPayload {
  const env = readEnv();
  const runtime = resolveMarketRuntimeConfig(market, env);
  const cashToCollect = assignment.order.balanceDueMinor > 0
    ? formatMoney(
        assignment.order.balanceDueMinor,
        assignment.order.currencyCode,
        runtime.locale,
      )
    : null;

  return {
    templateKey,
    driverName: assignment.partnerUser?.name ?? "there",
    orderReference: displayReference(assignment.order.publicId),
    outletName: assignment.order.outlet.name,
    pickupAddress: assignment.order.outlet.address,
    customerName:
      assignment.order.deliveryRecipient ?? assignment.order.customerName,
    dropAddress:
      formatAddress([
        assignment.order.addressLine1,
        assignment.order.addressLine2,
        assignment.order.city,
        assignment.order.postalCode,
      ]) ?? "Drop address not set",
    cashToCollect,
    deliveryUrl: `${runtime.publicUrl}/delivery/orders/${assignment.order.id}`,
  };
}

function toFeedbackReplyEmailPayload(
  market: Market,
  templateKey: string,
  input: {
    feedback: FeedbackReplyNotificationPayload["feedback"];
    reply: FeedbackReplyNotificationPayload["reply"];
  },
): FeedbackReplyEmailPayload {
  const env = readEnv();
  const runtime = resolveMarketRuntimeConfig(market, env);

  return {
    templateKey,
    orderReference: displayReference(input.feedback.order.publicId),
    customerName: input.feedback.order.customerName,
    outletName: input.feedback.outlet.name,
    brandName: input.feedback.brand.name,
    rating: input.feedback.rating,
    reviewText: input.feedback.reviewText,
    replyMessage: input.reply.message,
    orderUrl: `${runtime.publicUrl}/orders/${input.feedback.order.publicId}`,
  };
}

function displayReference(publicId: string) {
  return `#${publicId.slice(-6).toUpperCase()}`;
}

function label(value: string) {
  return value.replaceAll("_", " ");
}

function formatAddress(parts: Array<string | null>) {
  const address = parts
    .filter((part): part is string => Boolean(part && part.trim().length > 0))
    .join(", ");

  return address || null;
}

function formatMoney(
  amountMinor: number,
  currencyCode: string,
  locale: string,
) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode,
  }).format(amountMinor / 100);
}

function formatDateTime(value: Date, locale: string, timezone: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  }).format(value);
}

function paymentStatusLabel(order: OrderNotificationRow) {
  const payment = order.payments[0];

  if (!payment) {
    return order.balanceDueMinor > 0 ? "due at outlet" : "not required";
  }

  return `${label(payment.gateway)} ${label(payment.status)}`;
}
