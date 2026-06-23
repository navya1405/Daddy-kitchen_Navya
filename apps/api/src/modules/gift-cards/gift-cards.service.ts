import { prisma, type Market, type Prisma } from "@repo/db";

import { ValidationError } from "@/errors/validation-error.js";

type GiftCardClient = Pick<
  Prisma.TransactionClient,
  "giftCard" | "payment" | "giftCardLedger"
>;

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
  redeemerUserId: string | null;
}): Promise<GiftCardRedemption | null> {
  const code = normalizeGiftCardCode(input.giftCardCode);
  if (!code) return null;

  const giftCard = await validateGiftCard({
    client: prisma,
    code,
    market: input.market,
    currencyCode: input.currencyCode,
    redeemerUserId: input.redeemerUserId,
  });
  const amountMinor = Math.min(giftCard.currentBalanceMinor, input.totalMinor);

  return {
    giftCardId: giftCard.id,
    code: giftCard.code,
    amountMinor,
    balanceAfterMinor: giftCard.currentBalanceMinor - amountMinor,
  };
}

export async function redeemGiftCardForOrder(input: {
  tx: GiftCardClient;
  market: Market;
  currencyCode: string;
  orderId: string;
  actorUserId?: string | null;
  totalMinor: number;
  giftCardCode?: string;
}): Promise<GiftCardRedemption | null> {
  const code = normalizeGiftCardCode(input.giftCardCode);
  if (!code) return null;

  const giftCard = await validateGiftCard({
    client: input.tx,
    code,
    market: input.market,
    currencyCode: input.currencyCode,
    redeemerUserId: input.actorUserId ?? null,
  });
  const amountMinor = Math.min(giftCard.currentBalanceMinor, input.totalMinor);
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

  return {
    giftCardId: giftCard.id,
    code: giftCard.code,
    amountMinor,
    balanceAfterMinor,
  };
}
