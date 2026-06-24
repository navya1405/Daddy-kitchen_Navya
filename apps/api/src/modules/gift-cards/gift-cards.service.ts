import { randomBytes } from "node:crypto";

import type { MarketRuntimeConfig } from "@repo/config";
import { prisma, type Market, type Prisma } from "@repo/db";
import {
  marketDefaults,
  type GiftCardDenominationsDto,
  type GiftCardPurchaseIntentDto,
  type GiftCardPurchaseRequest,
  type NormalizedWebhookEvent,
} from "@repo/shared";

import { ValidationError } from "@/errors/validation-error.js";
import { logger } from "@/lib/logger.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { notifyGiftCardIssued } from "@/modules/notifications/notification-events.js";
import { resolvePaymentGateway } from "@/modules/payment/gateways/resolve-gateway.js";

type GiftCardClient = Pick<
  Prisma.TransactionClient,
  "giftCard" | "payment" | "giftCardLedger"
>;

type GiftCardCodeClient = Pick<Prisma.TransactionClient, "giftCard">;

type GiftCardPurchaseRow = Prisma.GiftCardPurchaseGetPayload<object>;

type GiftCardRedemption = {
  giftCardId: string;
  code: string;
  amountMinor: number;
  balanceAfterMinor: number;
};

function normalizeGiftCardCode(code: string | undefined): string | null {
  const normalized = code?.trim();
  return normalized ? normalized : null;
}

function normalizeGiftCardCodes(input: {
  giftCardCode?: string;
  giftCardCodes?: string[];
}): string[] {
  const codes = [input.giftCardCode, ...(input.giftCardCodes ?? [])]
    .map(normalizeGiftCardCode)
    .filter((code): code is string => Boolean(code));
  const seen = new Set<string>();

  return codes.filter((code) => {
    const key = code.toUpperCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function giftCardValidationIssue(message: string): ValidationError {
  return new ValidationError("Gift card is not valid.", [
    { path: "giftCardCode", message },
  ]);
}

/**
 * Resolves the account a gift card is being issued to. Gift cards are
 * account-bound stored value, so issuance targets a specific registered
 * account by id (selected via user search); a missing or soft-deleted account
 * is rejected.
 */
export async function resolveGiftCardRecipient(
  client: Pick<Prisma.TransactionClient, "user">,
  userId: string | null | undefined,
): Promise<{ id: string; name: string; email: string }> {
  if (!userId) {
    throw new ValidationError("Gift card recipient is required.", [
      {
        path: "recipientUserId",
        message: "Select the recipient account.",
      },
    ]);
  }

  const user = await client.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: { id: true, name: true, email: true },
  });

  if (!user) {
    throw new ValidationError("Gift card recipient must have an account.", [
      {
        path: "recipientUserId",
        message:
          "No active account matches this user. Gift cards can only be issued to a registered account.",
      },
    ]);
  }

  return user;
}

/**
 * Resolves the account a customer is buying a gift card for, by exact email.
 * Gift cards are account-bound stored value, so a customer purchase requires an
 * existing active account; an unknown email is rejected (no enumeration — the
 * customer only ever learns whether the address they typed has an account).
 * Mirrors {@link resolveGiftCardRecipient} but keyed on email instead of id.
 */
export async function resolveGiftCardRecipientByEmail(
  client: Pick<Prisma.TransactionClient, "user">,
  email: string,
): Promise<{ id: string; name: string; email: string }> {
  const user = await client.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" }, deletedAt: null },
    select: { id: true, name: true, email: true },
  });

  if (!user) {
    throw new ValidationError("Gift card recipient must have an account.", [
      {
        path: "recipientEmail",
        message:
          "No account matches this email. Gift cards can only be sent to a registered account.",
      },
    ]);
  }

  return user;
}

/**
 * Generates a market-prefixed gift card code that is unique across all cards.
 * Shared by admin complimentary issuance and customer purchase fulfilment.
 */
export async function generateUniqueGiftCardCode(
  client: GiftCardCodeClient,
  market: Market,
): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = `GC-${market}-${randomBytes(5).toString("hex").toUpperCase()}`;
    const existing = await client.giftCard.findFirst({
      where: { code },
      select: { id: true },
    });

    if (!existing) return code;
  }

  throw new ValidationError("Could not generate a unique gift card code.");
}

async function loadRedeemableGiftCard(input: {
  client: Pick<Prisma.TransactionClient, "giftCard">;
  code: string;
}) {
  return input.client.giftCard.findFirst({
    where: {
      code: { equals: input.code, mode: "insensitive" },
      deletedAt: null,
    },
  });
}

async function validateGiftCard(input: {
  client: Pick<Prisma.TransactionClient, "giftCard">;
  code: string;
  market: Market;
  currencyCode: string;
  redeemerUserId: string | null;
}) {
  const giftCard = await loadRedeemableGiftCard(input);

  if (!giftCard) throw giftCardValidationIssue("Gift card was not found.");

  // Gift cards hold real money and are registered to a single account; they are
  // not bearer codes. Only the recipient account may redeem, never a guest.
  if (!input.redeemerUserId) {
    throw giftCardValidationIssue(
      "Sign in with the account this gift card was issued to.",
    );
  }
  if (giftCard.recipientUserId !== input.redeemerUserId) {
    throw giftCardValidationIssue(
      "This gift card is registered to a different account.",
    );
  }

  if (giftCard.status !== "active")
    throw giftCardValidationIssue("Gift card is not active.");
  if (giftCard.market !== input.market) {
    throw giftCardValidationIssue("Gift card is not available in this market.");
  }
  if (giftCard.currencyCode !== input.currencyCode) {
    throw giftCardValidationIssue(
      "Gift card currency does not match this order.",
    );
  }
  if (giftCard.currentBalanceMinor <= 0) {
    throw giftCardValidationIssue("Gift card has no remaining balance.");
  }
  if (giftCard.expiresAt !== null) {
    throw giftCardValidationIssue(
      "Gift card expiry is not supported for checkout redemption.",
    );
  }

  return giftCard;
}

export async function quoteGiftCardRedemption(input: {
  market: Market;
  currencyCode: string;
  totalMinor: number;
  giftCardCode?: string;
  giftCardCodes?: string[];
  redeemerUserId: string | null;
}): Promise<GiftCardRedemption[]> {
  const codes = normalizeGiftCardCodes(input);
  if (!codes.length || input.totalMinor <= 0) return [];

  const redemptions: GiftCardRedemption[] = [];
  let remainingMinor = input.totalMinor;

  for (const code of codes) {
    if (remainingMinor <= 0) break;

    const giftCard = await validateGiftCard({
      client: prisma,
      code,
      market: input.market,
      currencyCode: input.currencyCode,
      redeemerUserId: input.redeemerUserId,
    });
    const amountMinor = Math.min(giftCard.currentBalanceMinor, remainingMinor);

    redemptions.push({
      giftCardId: giftCard.id,
      code: giftCard.code,
      amountMinor,
      balanceAfterMinor: giftCard.currentBalanceMinor - amountMinor,
    });
    remainingMinor -= amountMinor;
  }

  return redemptions;
}

export async function redeemGiftCardForOrder(input: {
  tx: GiftCardClient;
  market: Market;
  currencyCode: string;
  orderId: string;
  actorUserId?: string | null;
  totalMinor: number;
  giftCardCode?: string;
  giftCardCodes?: string[];
}): Promise<GiftCardRedemption[]> {
  const codes = normalizeGiftCardCodes(input);
  if (!codes.length || input.totalMinor <= 0) return [];

  const redemptions: GiftCardRedemption[] = [];
  let remainingMinor = input.totalMinor;

  for (const code of codes) {
    if (remainingMinor <= 0) break;

    const giftCard = await validateGiftCard({
      client: input.tx,
      code,
      market: input.market,
      currencyCode: input.currencyCode,
      redeemerUserId: input.actorUserId ?? null,
    });
    const amountMinor = Math.min(giftCard.currentBalanceMinor, remainingMinor);
    const balanceAfterMinor = giftCard.currentBalanceMinor - amountMinor;

    const payment = await input.tx.payment.create({
      data: {
        orderId: input.orderId,
        type: "gift_card",
        status: "completed",
        gateway: "gift_card",
        amountMinor,
        currencyCode: input.currencyCode,
        gatewayReference: giftCard.code,
        paidAt: new Date(),
        metadata: { giftCardId: giftCard.id, code: giftCard.code },
      },
      select: { id: true },
    });

    const updateResult = await input.tx.giftCard.updateMany({
      where: {
        id: giftCard.id,
        status: "active",
        currentBalanceMinor: { gte: amountMinor },
        deletedAt: null,
      },
      data: {
        currentBalanceMinor: { decrement: amountMinor },
        status: balanceAfterMinor === 0 ? "exhausted" : "active",
      },
    });

    if (updateResult.count !== 1) {
      throw giftCardValidationIssue(
        "Gift card balance changed before redemption.",
      );
    }

    await input.tx.giftCardLedger.create({
      data: {
        giftCardId: giftCard.id,
        orderId: input.orderId,
        paymentId: payment.id,
        actorUserId: input.actorUserId ?? null,
        entryType: "redemption",
        amountMinor,
        balanceAfterMinor,
        note: "Redeemed at checkout.",
        metadata: { code: giftCard.code },
      },
    });

    redemptions.push({
      giftCardId: giftCard.id,
      code: giftCard.code,
      amountMinor,
      balanceAfterMinor,
    });
    remainingMinor -= amountMinor;
  }

  return redemptions;
}

/**
 * The denominations a customer can buy in their market. Reads the active
 * `GiftCardDenominationConfig`; `enabled` is false (the buy flow shows "coming
 * soon") whenever the market has no live Stripe gateway or no active config.
 */
export async function getGiftCardDenominations(
  market: MarketRuntimeConfig,
): Promise<GiftCardDenominationsDto> {
  const config = await prisma.giftCardDenominationConfig.findUnique({
    where: { market: market.market },
  });
  const amountsMinor = config?.isActive ? config.amountsMinor : [];

  return {
    currencyCode: config?.currencyCode ?? marketDefaults[market.market].currency,
    amountsMinor,
    enabled: market.paymentProvider === "stripe" && amountsMinor.length > 0,
  };
}

/**
 * Creates a `pending` gift-card purchase and the gateway PaymentIntent that
 * funds it. The `GiftCard` itself is only materialised on webhook success
 * (see {@link fulfillGiftCardPurchase}) — this never grants stored value. The
 * recipient must be an existing account and the amount must match an active
 * market denomination; the flow is gated to Stripe markets only.
 */
export async function createGiftCardPurchase(input: {
  authorization: AuthorizationContext;
  market: MarketRuntimeConfig;
  body: GiftCardPurchaseRequest;
  idempotencyKey: string;
}): Promise<GiftCardPurchaseIntentDto> {
  const { authorization, market, body, idempotencyKey } = input;

  if (market.paymentProvider !== "stripe") {
    throw new ValidationError(
      "Gift card purchases are not available in this market yet.",
      [
        {
          path: "market",
          message: "Buying gift cards is not available in your region yet.",
        },
      ],
    );
  }

  const currencyCode = marketDefaults[market.market].currency;
  const config = await prisma.giftCardDenominationConfig.findUnique({
    where: { market: market.market },
  });
  const amountsMinor = config?.isActive ? config.amountsMinor : [];

  if (!amountsMinor.includes(body.amountMinor)) {
    throw new ValidationError("Choose a valid gift card amount.", [
      {
        path: "amountMinor",
        message: "Pick one of the available gift card amounts.",
      },
    ]);
  }

  const recipient = await resolveGiftCardRecipientByEmail(
    prisma,
    body.recipientEmail,
  );
  const gateway = resolvePaymentGateway(market);

  const purchase = await prisma.giftCardPurchase.create({
    data: {
      purchaserUserId: authorization.user.id,
      recipientUserId: recipient.id,
      recipientName: recipient.name,
      recipientEmail: recipient.email,
      message: body.message ?? null,
      amountMinor: body.amountMinor,
      currencyCode,
      market: market.market,
      status: "pending",
      gateway: gateway.provider,
    },
    select: { id: true },
  });

  const result = await gateway.createIntent({
    paymentId: purchase.id,
    amountMinor: body.amountMinor,
    currencyCode,
    market: market.market,
    idempotencyKey,
    metadata: { giftCardPurchaseId: purchase.id, kind: "gift_card_purchase" },
  });

  await prisma.giftCardPurchase.update({
    where: { id: purchase.id },
    data: { gatewayReference: result.providerRef },
  });

  return {
    purchaseId: purchase.id,
    provider: gateway.provider,
    providerRef: result.providerRef,
    clientSecret: result.clientSecret ?? null,
  };
}

/**
 * Finds the in-flight purchase a payment webhook belongs to, matched by the
 * gateway PaymentIntent reference. Used only when the event matches no `Payment`
 * (the order-bound path), so a gift-card purchase never collides with an order.
 */
export async function findGiftCardPurchaseForWebhook(
  providerRef: string,
): Promise<GiftCardPurchaseRow | null> {
  return prisma.giftCardPurchase.findFirst({
    where: { gatewayReference: providerRef },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Materialises the gift card once its purchase payment clears. Idempotent: the
 * `status: pending` guard on the claiming update means a duplicate or concurrent
 * webhook creates no second card (the whole transaction rolls back if the
 * purchase was already claimed). Emails the recipient on first fulfilment.
 */
export async function fulfillGiftCardPurchase(
  purchase: GiftCardPurchaseRow,
  event: NormalizedWebhookEvent,
): Promise<void> {
  if (purchase.status !== "pending" || purchase.giftCardId) {
    return;
  }

  const giftCardId = await prisma.$transaction(async (tx) => {
    const claimed = await tx.giftCardPurchase.updateMany({
      where: { id: purchase.id, status: "pending" },
      data: { status: "paid", paidAt: new Date() },
    });

    // Another webhook already fulfilled this purchase — do not mint a second
    // card. Returning null rolls nothing back (no card was created yet).
    if (claimed.count !== 1) {
      return null;
    }

    const code = await generateUniqueGiftCardCode(tx, purchase.market);
    const now = new Date();
    const giftCard = await tx.giftCard.create({
      data: {
        code,
        purchaserUserId: purchase.purchaserUserId,
        recipientUserId: purchase.recipientUserId,
        recipientName: purchase.recipientName,
        recipientEmail: purchase.recipientEmail,
        initialBalanceMinor: purchase.amountMinor,
        currentBalanceMinor: purchase.amountMinor,
        currencyCode: purchase.currencyCode,
        market: purchase.market,
        status: "active",
        expiresAt: null,
        purchasedAt: now,
        activatedAt: now,
      },
      select: { id: true, code: true },
    });

    await tx.giftCardLedger.create({
      data: {
        giftCardId: giftCard.id,
        actorUserId: purchase.purchaserUserId,
        entryType: "purchase",
        amountMinor: purchase.amountMinor,
        balanceAfterMinor: purchase.amountMinor,
        note: "Gift card purchased.",
        metadata: {
          code: giftCard.code,
          purchaseId: purchase.id,
          eventId: event.id,
        },
      },
    });

    await tx.giftCardPurchase.update({
      where: { id: purchase.id },
      data: { giftCardId: giftCard.id },
    });

    return giftCard.id;
  });

  if (giftCardId) {
    void notifyGiftCardIssued({ market: purchase.market, giftCardId });
  }
}

/**
 * Marks a still-pending purchase failed when its payment fails. No card is ever
 * created. Idempotent via the `status: pending` guard.
 */
export async function markGiftCardPurchaseFailed(
  purchase: GiftCardPurchaseRow,
  event: NormalizedWebhookEvent,
): Promise<void> {
  if (purchase.status !== "pending") {
    return;
  }

  await prisma.giftCardPurchase.updateMany({
    where: { id: purchase.id, status: "pending" },
    data: { status: "failed", failureMessage: event.failureMessage ?? null },
  });
}

export type GiftCardPurchaseReconciliationResult = {
  checked: number;
  fulfilled: number;
  failed: number;
  skipped: number;
  errors: number;
};

const GIFT_CARD_PURCHASE_RECONCILIATION_BATCH_SIZE = 25;
const GIFT_CARD_PURCHASE_RECONCILIATION_MIN_AGE_MS = 2 * 60 * 1000;

/**
 * Fallback for missed gift-card purchase webhooks. Mirrors the order-bound
 * payment reconciliation: for each stale `pending` purchase it re-reads the
 * gateway PaymentIntent status and replays the same fulfilment / failure path
 * the webhook would have taken. Both paths are idempotent (the `status: pending`
 * guards), so re-running is safe and never mints a duplicate card.
 */
export async function reconcilePendingGiftCardPurchases(input: {
  market: MarketRuntimeConfig;
}): Promise<GiftCardPurchaseReconciliationResult> {
  const gateway = resolvePaymentGateway(input.market);
  const result: GiftCardPurchaseReconciliationResult = {
    checked: 0,
    fulfilled: 0,
    failed: 0,
    skipped: 0,
    errors: 0,
  };

  if (!gateway.getPaymentStatus) {
    return result;
  }

  const pendingPurchases = await prisma.giftCardPurchase.findMany({
    where: {
      status: "pending",
      gateway: gateway.provider,
      gatewayReference: { not: null },
      market: input.market.market,
      createdAt: {
        lt: new Date(Date.now() - GIFT_CARD_PURCHASE_RECONCILIATION_MIN_AGE_MS),
      },
    },
    orderBy: { createdAt: "asc" },
    take: GIFT_CARD_PURCHASE_RECONCILIATION_BATCH_SIZE,
  });

  for (const purchase of pendingPurchases) {
    if (!purchase.gatewayReference) {
      result.skipped += 1;
      continue;
    }

    try {
      const event = await gateway.getPaymentStatus({
        providerRef: purchase.gatewayReference,
      });
      result.checked += 1;

      if (event.kind === "succeeded") {
        await fulfillGiftCardPurchase(purchase, event);
        result.fulfilled += 1;
      } else if (event.kind === "failed") {
        await markGiftCardPurchaseFailed(purchase, event);
        result.failed += 1;
      } else {
        result.skipped += 1;
      }
    } catch (error) {
      result.errors += 1;
      logger.warn(
        {
          event: "gift_card_purchase.reconciliation_purchase_failed",
          purchaseId: purchase.id,
          gatewayReference: purchase.gatewayReference,
          provider: gateway.provider,
          err: error,
        },
        "gift_card_purchase.reconciliation_purchase_failed",
      );
    }
  }

  return result;
}
