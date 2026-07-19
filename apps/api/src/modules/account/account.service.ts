import { prisma, type Market, type Prisma } from "@repo/db";
import type {
  AccountOrderDetailDto,
  AccountOrderListDto,
  AccountProfileDto,
  AccountProfileUpdateRequest,
  AccountRefundListDto,
  AccountSavedAddressCreateRequest,
  AccountSavedAddressDto,
  AccountSavedAddressListDto,
  AccountSavedAddressUpdateRequest,
  CustomerGiftCardListDto,
  CustomerPromoCodeListDto,
  GiftCardPurchaseHistoryDto,
  ProtectedAccountData,
  PublicCustomerOrderStatus,
} from "@repo/shared";

import { NotFoundError } from "@/errors/not-found-error.js";
import { toPaymentSummary } from "@/modules/orders/orders.service.js";
import { toOrderRefundSummary } from "@/modules/payment/refunds.service.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { eraseUserPersonalData } from "@/modules/retention/soft-delete-retention.js";

type AccountOrderListRow = Prisma.OrderGetPayload<{
  include: {
    outlet: { select: { id: true; code: true; name: true; city: true } };
    _count: { select: { items: true } };
    preOrder: {
      include: {
        slot: { select: { slotTime: true; cancellationWindowHours: true } };
      };
    };
  };
}>;

type AccountOrderDetailRow = Prisma.OrderGetPayload<{
  include: {
    outlet: { select: { id: true; code: true; name: true; city: true } };
    items: { orderBy: { sortOrder: "asc" } };
    adjustments: { orderBy: { createdAt: "asc" } };
    payments: {
      orderBy: { createdAt: "asc" };
      include: { refunds: { orderBy: { createdAt: "asc" } } };
    };
    deliveryAssignment: { select: { estimatedDeliveryMinutes: true } };
    statusLogs: { orderBy: { createdAt: "desc" }; take: 10 };
    preOrder: {
      include: {
        slot: { select: { slotTime: true; cancellationWindowHours: true } };
      };
    };
  };
}>;

type AccountProfileRow = Prisma.UserGetPayload<{
  include: { customerProfile: true };
}>;

type SavedAddressRow = Prisma.SavedAddressGetPayload<object>;

function toIso(value: Date): string {
  return value.toISOString();
}

function toPreOrderSummary(
  preOrder:
    | (Pick<Prisma.PreOrderGetPayload<object>, "mode" | "fulfillmentDate"> & {
        slot: {
          slotTime: string | null;
          cancellationWindowHours: number | null;
        } | null;
      })
    | null,
  order: { paidMinor: number; balanceDueMinor: number },
): AccountOrderDetailDto["preOrder"] {
  if (!preOrder) return null;
  const cancellationWindowHours = preOrder.slot?.cancellationWindowHours ?? null;
  const cancellationCutoffAt =
    cancellationWindowHours == null
      ? null
      : new Date(
          preOrder.fulfillmentDate.getTime() -
            cancellationWindowHours * 60 * 60 * 1000,
        ).toISOString();

  return {
    fulfillmentDate: preOrder.fulfillmentDate.toISOString().slice(0, 10),
    slotTime: preOrder.slot?.slotTime ?? null,
    mode: preOrder.mode === "advance" ? "advance" : "pay_later",
    depositPaidMinor: order.paidMinor,
    balanceDueMinor: order.balanceDueMinor,
    cancellationWindowHours,
    cancellationCutoffAt,
  };
}

function decimalToNumber(
  value: { toNumber: () => number } | number | null,
): number | null {
  if (value == null) return null;
  return typeof value === "number" ? value : value.toNumber();
}

function cancellationReasonFromStatusLogs(
  statusLogs: AccountOrderDetailRow["statusLogs"],
): string | null {
  const cancellationLog = statusLogs.find(
    (event) => event.status === "cancelled",
  );

  if (!cancellationLog) {
    return null;
  }

  const metadata = cancellationLog.metadata;
  if (
    metadata &&
    typeof metadata === "object" &&
    !Array.isArray(metadata) &&
    "cancellationReason" in metadata &&
    typeof metadata.cancellationReason === "string"
  ) {
    return metadata.cancellationReason;
  }

  return cancellationLog.note?.split(" — ")[0]?.trim() || null;
}

function toAccountOrderSummary(
  row: AccountOrderListRow,
): AccountOrderListDto["orders"][number] {
  return {
    publicId: row.publicId,
    status: row.status as PublicCustomerOrderStatus,
    fulfillmentType: row.fulfillmentType as "delivery" | "pickup",
    outlet: row.outlet,
    itemCount: row._count.items,
    currencyCode: row.currencyCode,
    totalMinor: row.totalMinor,
    paidMinor: row.paidMinor,
    balanceDueMinor: row.balanceDueMinor,
    placedAt: toIso(row.placedAt),
    prepEtaMinutes: row.prepEtaMinutes,
    preOrder: toPreOrderSummary(row.preOrder, row),
  };
}

function toAccountOrderDetail(
  row: AccountOrderDetailRow,
): AccountOrderDetailDto {
  return {
    publicId: row.publicId,
    savedAddressId: row.savedAddressId,
    status: row.status as PublicCustomerOrderStatus,
    currencyCode: row.currencyCode,
    fulfillmentType: row.fulfillmentType as "delivery" | "pickup",
    customer: {
      name: row.customerName,
      email: row.customerEmail,
      phone: row.customerPhone,
      note: row.customerNote,
    },
    outlet: row.outlet,
    deliveryAddress:
      row.fulfillmentType === "delivery"
        ? {
            line1: row.addressLine1,
            line2: row.addressLine2,
            city: row.city,
            postalCode: row.postalCode,
            instructions: row.deliveryInstructions,
          }
        : null,
    totals: {
      subtotalMinor: row.subtotalMinor,
      deliveryFeeMinor: row.deliveryFeeMinor,
      taxMinor: row.taxMinor,
      discountMinor: row.discountMinor,
      giftCardMinor: row.giftCardMinor,
      feeMinor: row.feeMinor,
      donationMinor: row.donationMinor,
      totalMinor: row.totalMinor,
      paidMinor: row.paidMinor,
      balanceDueMinor: row.balanceDueMinor,
    },
    payment: toPaymentSummary(row.payments[0], row),
    refunds: toOrderRefundSummary(row),
    cancellationReason:
      row.status === "cancelled"
        ? cancellationReasonFromStatusLogs(row.statusLogs)
        : null,
    prepEtaMinutes: row.prepEtaMinutes,
    deliveryEtaMinutes: row.deliveryAssignment?.estimatedDeliveryMinutes ?? null,
    adjustments: row.adjustments.map((adjustment) => ({
      kind: adjustment.kind,
      code: adjustment.code,
      name: adjustment.name,
      amountMinor: adjustment.amountMinor,
      rateBps: adjustment.rateBps,
      taxableAmountMinor: adjustment.taxableAmountMinor,
    })),
    items: row.items.map((item) => ({
      id: item.id,
      menuItemId: item.menuItemId,
      itemName: item.itemName,
      brandId: item.brandId,
      brandName: item.brandName,
      categoryName: item.categoryName,
      quantity: item.quantity,
      unitPriceMinor: item.unitPriceMinor,
      lineTotalMinor: item.lineTotalMinor,
      note: item.note,
      kitchen: null,
    })),
    placedAt: toIso(row.placedAt),
    preOrder: toPreOrderSummary(row.preOrder, row),
  };
}

function toAccountProfileDto(row: AccountProfileRow): AccountProfileDto {
  return {
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
    },
    customer: {
      phone: row.customerProfile?.phone ?? null,
      preferredRegionCode: row.customerProfile?.preferredRegionCode ?? null,
      marketingOptIn: row.customerProfile?.marketingOptIn ?? false,
      lastOrderAt: row.customerProfile?.lastOrderAt
        ? toIso(row.customerProfile.lastOrderAt)
        : null,
    },
  };
}

function toSavedAddressDto(row: SavedAddressRow): AccountSavedAddressDto {
  return {
    id: row.id,
    label: row.label,
    recipientName: row.recipientName,
    phone: row.phone,
    addressLine1: row.addressLine1,
    addressLine2: row.addressLine2,
    locality: row.locality,
    city: row.city,
    state: row.state,
    countryCode: row.countryCode,
    postalCode: row.postalCode,
    latitude: decimalToNumber(row.latitude),
    longitude: decimalToNumber(row.longitude),
    deliveryInstructions: row.deliveryInstructions,
    isDefault: row.isDefault,
    isActive: row.isActive,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function savedAddressData(
  market: Market,
  userId: string,
  input: AccountSavedAddressCreateRequest,
) {
  return {
    userId,
    market,
    label: input.label,
    recipientName: input.recipientName,
    phone: input.phone ?? null,
    addressLine1: input.addressLine1,
    addressLine2: input.addressLine2 ?? null,
    locality: input.locality ?? null,
    city: input.city ?? null,
    state: input.state ?? null,
    countryCode: input.countryCode,
    postalCode: input.postalCode,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    deliveryInstructions: input.deliveryInstructions ?? null,
    isDefault: input.isDefault ?? false,
    isActive: true,
  };
}

function savedAddressUpdateData(input: AccountSavedAddressUpdateRequest) {
  return {
    label: input.label ?? undefined,
    recipientName: input.recipientName ?? undefined,
    phone: input.phone === undefined ? undefined : input.phone,
    addressLine1: input.addressLine1 ?? undefined,
    addressLine2:
      input.addressLine2 === undefined ? undefined : input.addressLine2,
    locality: input.locality === undefined ? undefined : input.locality,
    city: input.city === undefined ? undefined : input.city,
    state: input.state === undefined ? undefined : input.state,
    countryCode: input.countryCode ?? undefined,
    postalCode: input.postalCode ?? undefined,
    latitude: input.latitude === undefined ? undefined : input.latitude,
    longitude: input.longitude === undefined ? undefined : input.longitude,
    deliveryInstructions:
      input.deliveryInstructions === undefined
        ? undefined
        : input.deliveryInstructions,
    isDefault: input.isDefault ?? undefined,
  };
}

async function requireOwnedSavedAddress(
  userId: string,
  market: Market,
  id: string,
) {
  const row = await prisma.savedAddress.findFirst({
    where: { id, userId, market, isActive: true, deletedAt: null },
    select: { id: true },
  });

  if (!row) {
    throw new NotFoundError("Saved address not found.");
  }
}

export function getCurrentAccount(
  authorization: AuthorizationContext,
  market: Market,
): ProtectedAccountData {
  return {
    message: "Signed-in customer session is active.",
    market,
    user: authorization.user,
    memberships: authorization.memberships.map((membership) => ({
      id: membership.id,
      role: membership.role,
      outletCode: membership.outletCode,
      outletName: membership.outletName,
    })),
  };
}

export function eraseCurrentAccount(authorization: AuthorizationContext) {
  return eraseUserPersonalData(authorization.user.id);
}

export async function listAccountOrders(
  authorization: AuthorizationContext,
  market: Market,
): Promise<AccountOrderListDto> {
  const rows = await prisma.order.findMany({
    where: {
      market,
      userId: authorization.user.id,
      isGuest: false,
    },
    include: {
      outlet: { select: { id: true, code: true, name: true, city: true } },
      _count: { select: { items: true } },
      preOrder: {
        include: {
          slot: { select: { slotTime: true, cancellationWindowHours: true } },
        },
      },
    },
    orderBy: { placedAt: "desc" },
  });

  return { orders: rows.map(toAccountOrderSummary) };
}

export async function listAccountRefunds(
  authorization: AuthorizationContext,
  market: Market,
): Promise<AccountRefundListDto> {
  const rows = await prisma.order.findMany({
    where: {
      market,
      userId: authorization.user.id,
      isGuest: false,
      payments: { some: { refunds: { some: {} } } },
    },
    include: {
      payments: {
        orderBy: { createdAt: "asc" },
        include: { refunds: { orderBy: { createdAt: "desc" } } },
      },
    },
    orderBy: { placedAt: "desc" },
  });

  return {
    refunds: rows
      .flatMap((row) => toOrderRefundSummary(row).lines)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

/**
 * Lists promo codes the signed-in customer can currently use: active, in their
 * validity window, scoped to this market (or market-agnostic), and not of the
 * partner-private `corporate` type. Codes whose global or per-user redemption
 * limit is already reached are filtered out so the list only shows offers that
 * will actually apply. Eligibility tied to a specific cart (minimum order,
 * brand, outlet) is still enforced at quote time when the code is applied.
 */
export async function listAccountPromoCodes(
  authorization: AuthorizationContext,
  market: Market,
): Promise<CustomerPromoCodeListDto> {
  const now = new Date();
  const rows = await prisma.promoCode.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      type: "promo",
      // Club offers are copied manually from /club, never auto-listed here.
      clubVisible: false,
      AND: [
        { OR: [{ market: null }, { market }] },
        { OR: [{ validTo: null }, { validTo: { gt: now } }] },
      ],
      validFrom: { lte: now },
    },
    orderBy: { validFrom: "desc" },
  });

  // Drop codes whose global or per-user redemption limit is already reached so
  // the customer never sees an offer that would be rejected on apply.
  const limited = rows.filter(
    (row) => row.usageLimit != null || row.perUserLimit != null,
  );
  const limitedIds = limited.map((row) => row.id);

  const [globalUsage, userUsage] = limitedIds.length
    ? await Promise.all([
        prisma.promoUsage.groupBy({
          by: ["promoCodeId"],
          where: { promoCodeId: { in: limitedIds } },
          _count: { _all: true },
        }),
        prisma.promoUsage.groupBy({
          by: ["promoCodeId"],
          where: {
            promoCodeId: { in: limitedIds },
            userId: authorization.user.id,
          },
          _count: { _all: true },
        }),
      ])
    : [[], []];

  const globalCountById = new Map(
    globalUsage.map((entry) => [entry.promoCodeId, entry._count._all]),
  );
  const userCountById = new Map(
    userUsage.map((entry) => [entry.promoCodeId, entry._count._all]),
  );

  const usable = rows.filter((row) => {
    if (
      row.usageLimit != null &&
      (globalCountById.get(row.id) ?? 0) >= row.usageLimit
    ) {
      return false;
    }
    if (
      row.perUserLimit != null &&
      (userCountById.get(row.id) ?? 0) >= row.perUserLimit
    ) {
      return false;
    }
    return true;
  });

  return {
    promoCodes: usable.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      description: row.description,
      discountType: row.discountType,
      amountMinor: row.amountMinor,
      percentageBasisPoints: row.percentageBasisPoints,
      maxDiscountMinor: row.maxDiscountMinor,
      minimumOrderMinor: row.minimumOrderMinor,
      validTo: row.validTo ? toIso(row.validTo) : null,
    })),
  };
}

/**
 * Lists gift cards the signed-in customer owns — either purchased themselves or
 * received at their account email — that still have a redeemable balance in
 * this market. Only cards that would pass checkout redemption are returned.
 */
export async function listAccountGiftCards(
  authorization: AuthorizationContext,
  market: Market,
): Promise<CustomerGiftCardListDto> {
  const email = authorization.user.email?.trim();
  const rows = await prisma.giftCard.findMany({
    where: {
      deletedAt: null,
      status: "active",
      market,
      currentBalanceMinor: { gt: 0 },
      expiresAt: null,
      OR: [
        { purchaserUserId: authorization.user.id },
        ...(email
          ? [
              {
                recipientEmail: { equals: email, mode: "insensitive" as const },
              },
            ]
          : []),
      ],
    },
    orderBy: { purchasedAt: "desc" },
  });

  return {
    giftCards: rows.map((row) => ({
      id: row.id,
      code: row.code,
      currentBalanceMinor: row.currentBalanceMinor,
      initialBalanceMinor: row.initialBalanceMinor,
      currencyCode: row.currencyCode,
      status: row.status,
      expiresAt: row.expiresAt ? toIso(row.expiresAt) : null,
    })),
  };
}

/**
 * Lists gift cards the signed-in customer has *bought* in this market — for a
 * friend or themselves — newest first, including pending and failed attempts.
 * This is the buyer's purchase history, distinct from {@link listAccountGiftCards}
 * which lists cards redeemable by the account.
 */
export async function listAccountGiftCardPurchases(
  authorization: AuthorizationContext,
  market: Market,
): Promise<GiftCardPurchaseHistoryDto> {
  const rows = await prisma.giftCardPurchase.findMany({
    where: {
      market,
      purchaserUserId: authorization.user.id,
    },
    orderBy: { createdAt: "desc" },
  });

  return {
    purchases: rows.map((row) => ({
      id: row.id,
      amountMinor: row.amountMinor,
      currencyCode: row.currencyCode,
      status: row.status,
      recipientEmail: row.recipientEmail,
      recipientName: row.recipientName,
      message: row.message,
      createdAt: toIso(row.createdAt),
      paidAt: row.paidAt ? toIso(row.paidAt) : null,
    })),
  };
}

export async function getAccountOrder(
  authorization: AuthorizationContext,
  market: Market,
  publicId: string,
): Promise<AccountOrderDetailDto> {
  const row = await prisma.order.findFirst({
    where: {
      market,
      publicId,
      userId: authorization.user.id,
      isGuest: false,
    },
    include: {
      outlet: { select: { id: true, code: true, name: true, city: true } },
      items: { orderBy: { sortOrder: "asc" } },
      adjustments: { orderBy: { createdAt: "asc" } },
      payments: {
        orderBy: { createdAt: "asc" },
        include: { refunds: { orderBy: { createdAt: "asc" } } },
      },
      deliveryAssignment: { select: { estimatedDeliveryMinutes: true } },
      statusLogs: { orderBy: { createdAt: "desc" }, take: 10 },
      preOrder: {
        include: {
          slot: { select: { slotTime: true, cancellationWindowHours: true } },
        },
      },
    },
  });

  if (!row) {
    throw new NotFoundError("Order not found.");
  }

  return toAccountOrderDetail(row);
}

export async function getAccountProfile(
  authorization: AuthorizationContext,
): Promise<AccountProfileDto> {
  const row = await prisma.user.findUnique({
    where: { id: authorization.user.id },
    include: { customerProfile: true },
  });

  if (!row) {
    throw new NotFoundError("Account not found.");
  }

  return toAccountProfileDto(row);
}

export async function updateAccountProfile(
  authorization: AuthorizationContext,
  input: AccountProfileUpdateRequest,
): Promise<AccountProfileDto> {
  await prisma.$transaction(async (tx) => {
    if (input.name !== undefined) {
      await tx.user.update({
        where: { id: authorization.user.id },
        data: { name: input.name },
      });
    }

    const customerData = {
      phone: input.phone === undefined ? undefined : input.phone,
      preferredRegionCode:
        input.preferredRegionCode === undefined
          ? undefined
          : input.preferredRegionCode,
      marketingOptIn: input.marketingOptIn ?? undefined,
    };
    const hasCustomerUpdate = Object.values(customerData).some(
      (value) => value !== undefined,
    );

    if (hasCustomerUpdate) {
      await tx.customerProfile.upsert({
        where: { userId: authorization.user.id },
        update: customerData,
        create: {
          userId: authorization.user.id,
          phone: input.phone ?? null,
          preferredRegionCode: input.preferredRegionCode ?? null,
          marketingOptIn: input.marketingOptIn ?? false,
        },
      });
    }
  });

  return getAccountProfile(authorization);
}

export async function listSavedAddresses(
  authorization: AuthorizationContext,
  market: Market,
): Promise<AccountSavedAddressListDto> {
  const rows = await prisma.savedAddress.findMany({
    where: {
      userId: authorization.user.id,
      market,
      isActive: true,
      deletedAt: null,
    },
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
  });

  return { addresses: rows.map(toSavedAddressDto) };
}

export async function createSavedAddress(
  authorization: AuthorizationContext,
  market: Market,
  input: AccountSavedAddressCreateRequest,
): Promise<AccountSavedAddressDto> {
  const row = await prisma.$transaction(async (tx) => {
    const existingAddress = input.isDefault
      ? null
      : await tx.savedAddress.findFirst({
          where: {
            userId: authorization.user.id,
            market,
            isActive: true,
            deletedAt: null,
          },
          select: { id: true },
        });
    const shouldSetDefault = input.isDefault || !existingAddress;

    if (shouldSetDefault) {
      await tx.savedAddress.updateMany({
        where: {
          userId: authorization.user.id,
          market,
          isActive: true,
          deletedAt: null,
        },
        data: { isDefault: false },
      });
    }

    return tx.savedAddress.create({
      data: {
        ...savedAddressData(market, authorization.user.id, input),
        isDefault: shouldSetDefault,
      },
    });
  });

  return toSavedAddressDto(row);
}

export async function updateSavedAddress(
  authorization: AuthorizationContext,
  market: Market,
  id: string,
  input: AccountSavedAddressUpdateRequest,
): Promise<AccountSavedAddressDto> {
  await requireOwnedSavedAddress(authorization.user.id, market, id);

  const row = await prisma.$transaction(async (tx) => {
    if (input.isDefault) {
      await tx.savedAddress.updateMany({
        where: {
          userId: authorization.user.id,
          market,
          isActive: true,
          deletedAt: null,
          NOT: { id },
        },
        data: { isDefault: false },
      });
    }

    return tx.savedAddress.update({
      where: { id },
      data: savedAddressUpdateData(input),
    });
  });

  return toSavedAddressDto(row);
}

export async function deleteSavedAddress(
  authorization: AuthorizationContext,
  market: Market,
  id: string,
): Promise<{ id: string; deleted: true }> {
  await requireOwnedSavedAddress(authorization.user.id, market, id);

  await prisma.savedAddress.update({
    where: { id },
    data: {
      isActive: false,
      isDefault: false,
      deletedAt: new Date(),
      deletedBy: authorization.user.id,
    },
  });

  return { id, deleted: true };
}
