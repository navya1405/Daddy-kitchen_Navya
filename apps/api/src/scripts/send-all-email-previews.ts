import type {
  DeliveryStatus,
  MembershipRole,
  OrderStatus,
  RefundStatus,
} from "@repo/db";

import { sendSmtpEmail } from "@/modules/notifications/email-provider.js";
import type { RenderedEmailTemplate } from "@/modules/notifications/notification.types.js";
import {
  renderEmailVerificationOtpEmail,
  renderPasswordResetOtpEmail,
  renderWelcomeEmail,
} from "@/modules/notifications/templates/auth-email.js";
import { renderDeliveryStatusEmail } from "@/modules/notifications/templates/delivery-email.js";
import { renderFeedbackReplyEmail } from "@/modules/notifications/templates/feedback-email.js";
import {
  renderGiftCardExhaustedEmail,
  renderGiftCardIssuedEmail,
  renderGiftCardRedeemedEmail,
} from "@/modules/notifications/templates/gift-card-email.js";
import {
  type OrderEmailPayload,
  renderOrderCancelledEmail,
  renderOrderPlacedEmail,
  renderOrderStatusEmail,
  renderPreorderCancelledEmail,
} from "@/modules/notifications/templates/order-email.js";
import {
  type PaymentEmailPayload,
  renderPaymentFailedEmail,
  renderPaymentSucceededEmail,
  renderRefundCreatedEmail,
  renderRefundStatusEmail,
} from "@/modules/notifications/templates/payment-email.js";
import {
  renderAdminAccessGrantedEmail,
  renderStaffRoleAssignedEmail,
  renderStaffRoleChangedEmail,
  renderStaffRoleDeactivatedEmail,
} from "@/modules/notifications/templates/staff-email.js";

/**
 * Renders every transactional email template once with sample data and sends
 * them to a single address, so the branded HTML can be eyeballed without going
 * through the real notification flow.
 *
 * Usage:
 *   pnpm --filter @repo/api test:email:all -- --to you@example.com
 *
 * Optional:
 *   --prefix "[Preview] "   Subject prefix (default "[Preview] ")
 *   --delay 400             Milliseconds to wait between sends (default 400)
 */

type Args = {
  to?: string;
  prefix: string;
  delay: number;
};

const DEFAULT_PREFIX = "[Preview] ";
const DEFAULT_DELAY_MS = 400;

// --- Sample payloads ---------------------------------------------------------

const orderPayload: OrderEmailPayload = {
  templateKey: "preview",
  orderReference: "DK-10432",
  customerName: "Priya Sharma",
  outletName: "Daddy's Kitchen — Koramangala",
  fulfillmentType: "Delivery",
  scheduledFor: "Today, 7:30 PM",
  total: "₹842.00",
  currencyCode: "INR",
  paymentStatus: "Paid",
  trackingUrl: "https://app.daddyskitchen.example/orders/DK-10432",
  cancellationReason: "Outlet closed early",
  refundStatus: "Refund initiated",
  refundAmount: "₹842.00",
};

const paymentPayload: PaymentEmailPayload = {
  templateKey: "preview",
  orderReference: "DK-10432",
  customerName: "Priya Sharma",
  outletName: "Daddy's Kitchen — Koramangala",
  amount: "₹842.00",
  remainingBalance: "₹150.00",
  trackingUrl: "https://app.daddyskitchen.example/orders/DK-10432",
  failureMessage: "Card declined by issuer",
};

const orderStatuses: OrderStatus[] = [
  "confirmed",
  "preparing",
  "ready",
  "collected",
  "completed",
  "cancelled",
];

const refundStatuses: RefundStatus[] = ["initiated", "completed", "failed"];

const deliveryStatuses: DeliveryStatus[] = [
  "assigned",
  "picked_up",
  "en_route",
  "delivered",
  "failed",
];

const staffRole: MembershipRole = "kitchen_staff";

// --- Template catalogue ------------------------------------------------------

function buildPreviews(): Array<{ label: string; email: RenderedEmailTemplate }> {
  const previews: Array<{ label: string; email: RenderedEmailTemplate }> = [];

  const add = (label: string, email: RenderedEmailTemplate | null) => {
    if (email) {
      previews.push({ label, email });
    }
  };

  // Auth
  add(
    "auth.verification_otp",
    renderEmailVerificationOtpEmail({
      templateKey: "preview",
      otp: "482913",
      expiresInMinutes: 5,
    }),
  );
  add(
    "auth.password_reset_otp",
    renderPasswordResetOtpEmail({
      templateKey: "preview",
      otp: "715204",
      expiresInMinutes: 10,
    }),
  );
  add(
    "auth.welcome",
    renderWelcomeEmail({
      templateKey: "preview",
      name: "Priya Sharma",
      appUrl: "https://app.daddyskitchen.example",
    }),
  );

  // Order
  add("order.placed", renderOrderPlacedEmail(orderPayload));
  add("order.cancelled_custom", renderOrderCancelledEmail(orderPayload));
  add(
    "order.cancelled_uncharged",
    renderOrderCancelledEmail({ ...orderPayload, refundAmount: null }),
  );
  add("order.preorder_cancelled", renderPreorderCancelledEmail(orderPayload));
  for (const status of orderStatuses) {
    add(`order.${status}`, renderOrderStatusEmail(status, orderPayload));
  }

  // Payment
  add("payment.succeeded", renderPaymentSucceededEmail(paymentPayload));
  add("payment.failed", renderPaymentFailedEmail(paymentPayload));
  add("refund.created", renderRefundCreatedEmail(paymentPayload));
  for (const status of refundStatuses) {
    add(`refund.${status}`, renderRefundStatusEmail(status, paymentPayload));
  }

  // Delivery
  for (const status of deliveryStatuses) {
    add(`delivery.${status}`, renderDeliveryStatusEmail(status, orderPayload));
  }

  // Feedback
  add(
    "feedback.reply",
    renderFeedbackReplyEmail({
      templateKey: "preview",
      orderReference: "DK-10432",
      customerName: "Priya Sharma",
      outletName: "Daddy's Kitchen — Koramangala",
      brandName: "Daddy's Kitchen",
      rating: 4,
      reviewText: "Loved the biryani, delivery was a touch slow.",
      replyMessage:
        "Thanks so much for the kind words, Priya! We're working on faster deliveries — hope to see you again soon.",
      orderUrl: "https://app.daddyskitchen.example/orders/DK-10432",
    }),
  );

  // Gift card
  add(
    "gift_card.issued",
    renderGiftCardIssuedEmail({
      templateKey: "preview",
      recipientName: "Priya Sharma",
      code: "DK-GIFT-8842",
      value: "₹1,000.00",
      expiresAt: "31 Dec 2026",
    }),
  );
  add(
    "gift_card.redeemed",
    renderGiftCardRedeemedEmail({
      templateKey: "preview",
      recipientName: "Priya Sharma",
      code: "DK-GIFT-8842",
      amount: "₹350.00",
      balance: "₹650.00",
      outletName: "Daddy's Kitchen — Koramangala",
    }),
  );
  add(
    "gift_card.exhausted",
    renderGiftCardExhaustedEmail({
      templateKey: "preview",
      recipientName: "Priya Sharma",
      code: "DK-GIFT-8842",
      balance: "₹0.00",
    }),
  );

  // Staff
  const staffPayload = {
    templateKey: "preview",
    userName: "Ravi Kumar",
    role: staffRole,
    outletName: "Daddy's Kitchen — Koramangala",
    market: "IN",
  } as const;
  add("staff.role_assigned", renderStaffRoleAssignedEmail(staffPayload));
  add("staff.role_changed", renderStaffRoleChangedEmail(staffPayload));
  add("staff.role_deactivated", renderStaffRoleDeactivatedEmail(staffPayload));
  add("admin.access_granted", renderAdminAccessGrantedEmail(staffPayload));

  return previews;
}

// --- Runner ------------------------------------------------------------------

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!args.to) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  const previews = buildPreviews();
  console.log(
    `Sending ${previews.length} preview emails to ${args.to} ...\n`,
  );

  let sent = 0;
  const failures: Array<{ label: string; error: string }> = [];

  for (const { label, email } of previews) {
    const subject = `${args.prefix}${label} — ${email.subject}`;
    try {
      const result = await sendSmtpEmail({
        to: args.to,
        subject,
        text: email.text,
        html: email.html,
      });
      sent += 1;
      console.log(
        `  ✓ ${label.padEnd(26)} ${result.messageId ?? "(no message id)"}`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push({ label, error: message });
      console.error(`  ✗ ${label.padEnd(26)} ${message}`);
    }

    if (args.delay > 0) {
      await sleep(args.delay);
    }
  }

  console.log(
    `\nDone. ${sent}/${previews.length} sent, ${failures.length} failed.`,
  );

  if (failures.length > 0) {
    process.exitCode = 1;
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseArgs(argv: string[]): Args {
  const args: Args = {
    prefix: DEFAULT_PREFIX,
    delay: DEFAULT_DELAY_MS,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = argv[index + 1];

    if (arg === "--") {
      continue;
    }

    if (arg === "--to" && next) {
      args.to = next;
      index += 1;
      continue;
    }

    if (arg === "--prefix" && next !== undefined) {
      args.prefix = next;
      index += 1;
      continue;
    }

    if (arg === "--delay" && next) {
      const parsed = Number(next);
      if (Number.isFinite(parsed) && parsed >= 0) {
        args.delay = parsed;
      }
      index += 1;
    }
  }

  return args;
}

function printUsage() {
  console.error(
    [
      "Usage:",
      "  pnpm --filter @repo/api test:email:all -- --to recipient@example.com",
      "",
      "Optional:",
      '  --prefix "[Preview] "   Subject prefix (default "[Preview] ")',
      "  --delay 400             Milliseconds between sends (default 400)",
      "",
      "Requires SMTP env vars (SMTP_HOST, SMTP_FROM, ...) to be configured.",
    ].join("\n"),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
