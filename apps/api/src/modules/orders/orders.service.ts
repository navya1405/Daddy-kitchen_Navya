import { createHmac, createHash, timingSafeEqual } from "node:crypto";

import { readEnv } from "@repo/config";
import { Prisma, prisma, type Market } from "@repo/db";
import type {
  PublicOrderCancelDto,
  PublicOrderCancelRequest,
  PublicCustomerOrderStatus,
  PublicGuestTrackedOrderListDto,
  PublicOrderDetailDto,
  PublicOrderTimelineDto,
  PublicOrderCreateDto,
  PublicOrderCreateRequest,
} from "@repo/shared";
import type { CookieOptions } from "express";

import { AuthenticationError } from "@/errors/auth-error.js";
import { ConflictError } from "@/errors/conflict-error.js";
import { ForbiddenError } from "@/errors/forbidden-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import { quoteCheckoutForOrder } from "@/modules/checkout/checkout.service.js";
import { redeemGiftCardForOrder } from "@/modules/gift-cards/gift-cards.service.js";
import {
  notifyGiftCardRedeemed,
  notifyOrderPlaced,
  notifyPreorderCancelled,
} from "@/modules/notifications/notification-events.js";
import {
  createOrderRefundRequests,
  getRefundablePaymentRequests,
  toOrderRefundSummary,
} from "@/modules/payment/refunds.service.js";
import { assertCouponUsageAvailableForOrder } from "@/modules/pricing/pricing.service.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { assertPaymentMethodAllowed } from "@/modules/payment/payment-policy.js";

const idempotencyTtlHours = 24;
const guestTrackingCookieDays = 7;
const guestTrackingCookiePrefix = "dk_order_tracking_";
const maxGuestTrackedOrders = 20;

type OrderSnapshotMenuItem = Prisma.MenuItemGetPayload<{
  include: { brand: true; category: true; kitchen: true };
}>;

type GuestTrackingCookie = {
  name: string;
  value: string;
  options: CookieOptions;
};

type PublicOrderRow = Prisma.OrderGetPayload<{
  include: {
    outlet: { select: { id: true; code: true; name: true; city: true } };
    items: { orderBy: { sortOrder: "asc" } };
    adjustments: { orderBy: { createdAt: "asc" } };
    payments: {
      orderBy: { createdAt: "asc" };
      include: { refunds: { orderBy: { createdAt: "asc" } } };
    };
    deliveryAssignment: {
      select: { estimatedDeliveryMinutes: true };
    };
    statusLogs: { orderBy: { createdAt: "desc" }; take: 10 };
    preOrder: {
      include: {
        slot: { select: { slotTime: true; cancellationWindowHours: true } };
      };
    };
  };
}>;

type PublicOrderEventsRow = Prisma.OrderGetPayload<{
  include: { statusLogs: { orderBy: { createdAt: "asc" } } };
}>;

type PublicOrderCancellationRow = Prisma.OrderGetPayload<{
  include: {
    preOrder: {
      include: {
        slot: { select: { cancellationWindowHours: true } };
      };
    };
    payments: {
      include: { refunds: true };
      orderBy: { createdAt: "asc" };
    };
  };
}>;

type GuestTrackedOrderRow = Prisma.OrderGetPayload<{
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

type SavedAddressForOrder = Prisma.SavedAddressGetPayload<object>;

type SavedAddressTransaction = Pick<Prisma.TransactionClient, "savedAddress">;

type OrderAddressSnapshot = {
  savedAddressId: string | null;
  deliveryRecipient: string | null;
  deliveryPhone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  locality: string | null;
  city: string | null;
  state: string | null;
  countryCode: string | null;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
  deliveryInstructions: string | null;
};

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }

  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(",")}}`;
}

function hashOrderRequest(
  market: Market,
  body: PublicOrderCreateRequest,
): string {
  return createHash("sha256")
    .update(stableStringify({ market, body }))
    .digest("hex");
}

function idempotencyExpiry(): Date {
  return new Date(Date.now() + idempotencyTtlHours * 60 * 60 * 1000);
}

function decimalToNumber(
  value: { toNumber: () => number } | number | null,
): number | null {
  if (value == null) return null;
  return typeof value === "number" ? value : value.toNumber();
}

function countryCodeForMarket(market: Market): string {
  return market === "UK" ? "GB" : "IN";
}

function guestTrackingCookieName(publicId: string): string {
  return `${guestTrackingCookiePrefix}${publicId}`;
}

function signGuestTrackingToken(publicId: string, expiresAt: number): string {
  const env = readEnv();
  const payload = `${publicId}.${expiresAt}`;
  const signature = createHmac(
    "sha256",
    env.BETTER_AUTH_SECRET ?? env.JWT_ACCESS_SECRET,
  )
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

function verifyGuestTrackingToken(
  publicId: string,
  token: string | null,
): boolean {
  if (!token) return false;

  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== publicId) return false;

  const expiresAt = Number(parts[1]);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false;

  const expected = signGuestTrackingToken(publicId, expiresAt);
  const actualBuffer = Buffer.from(token);
  const expectedBuffer = Buffer.from(expected);

  return (
    actualBuffer.length === expectedBuffer.length &&
    timingSafeEqual(actualBuffer, expectedBuffer)
  );
}

function decodeCookieValue(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

function readCookie(
  cookieHeader: string | undefined,
  name: string,
): string | null {
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const [rawName, ...rawValue] = part.trim().split("=");
    if (rawName === name) {
      return decodeCookieValue(rawValue.join("="));
    }
  }

  return null;
}

function readGuestTrackingTokens(
  cookieHeader: string | undefined,
): Map<string, string> {
  const tokens = new Map<string, string>();
  if (!cookieHeader) return tokens;

  for (const part of cookieHeader.split(";")) {
    const [rawName, ...rawValue] = part.trim().split("=");
    if (!rawName) continue;
    if (!rawName.startsWith(guestTrackingCookiePrefix)) continue;

    const publicId = rawName.slice(guestTrackingCookiePrefix.length);
    const token = decodeCookieValue(rawValue.join("="));

    if (publicId && token) {
      tokens.set(publicId, token);
    }
  }

  return tokens;
}

export function hasOrderAccess(input: {
  order: { publicId: string; userId: string | null; isGuest: boolean };
  authorization: AuthorizationContext | null | undefined;
  cookieHeader: string | undefined;
}): boolean {
  if (
    input.order.userId &&
    input.authorization?.user.id === input.order.userId
  ) {
    return true;
  }

  if (!input.order.isGuest) {
    return false;
  }

  const token = readCookie(
    input.cookieHeader,
    guestTrackingCookieName(input.order.publicId),
  );

  return verifyGuestTrackingToken(input.order.publicId, token);
}

export function requireOrderAccess(input: Parameters<typeof hasOrderAccess>[0]) {
  if (!hasOrderAccess(input)) {
    throw new ForbiddenError(
      "Order access requires the owner session or guest tracking token.",
    );
  }
}

export function createGuestTrackingCookie(
  publicId: string,
): GuestTrackingCookie {
  const env = readEnv();
  const maxAge = guestTrackingCookieDays * 24 * 60 * 60 * 1000;
  const expiresAt = Date.now() + maxAge;

  return {
    name: guestTrackingCookieName(publicId),
    value: signGuestTrackingToken(publicId, expiresAt),
    options: {
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      path: "/",
      maxAge,
    },
  };
}

function responseForOrder(input: {
  publicId: string;
  currencyCode: string;
  fulfillmentType: PublicOrderCreateRequest["fulfillmentType"];
  totals: PublicOrderCreateDto["totals"];
  paymentMethod: PublicOrderCreateRequest["paymentMethod"];
  paymentAmountMinor?: number;
  paidMinor?: number;
  balanceDueMinor?: number;
}): PublicOrderCreateDto {
  return {
    publicId: input.publicId,
    status: "placed",
    currencyCode: input.currencyCode,
    fulfillmentType: input.fulfillmentType,
    totals: input.totals,
    payment: {
      method: input.paymentMethod,
      status: "pending",
      amountMinor: input.paymentAmountMinor ?? input.totals.balanceDueMinor,
      paidMinor: input.paidMinor ?? input.totals.giftCardMinor,
      balanceDueMinor: input.balanceDueMinor ?? input.totals.balanceDueMinor,
      instrument: null,
      giftCardMinor: input.totals.giftCardMinor,
    },
    trackingUrl: `/orders/${input.publicId}`,
  };
}

function toIso(value: Date): string {
  return value.toISOString();
}

function toDateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function toPreOrderSummary(
  preOrder:
    | (Pick<
        Prisma.PreOrderGetPayload<object>,
        "mode" | "fulfillmentDate"
      > & {
        slot: {
          slotTime: string | null;
          cancellationWindowHours: number | null;
        } | null;
      })
    | null,
  order: Pick<PublicOrderRow, "paidMinor" | "balanceDueMinor">,
): PublicOrderDetailDto["preOrder"] {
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
    fulfillmentDate: toDateOnly(preOrder.fulfillmentDate),
    slotTime: preOrder.slot?.slotTime ?? null,
    mode: preOrder.mode === "advance" ? "advance" : "pay_later",
    depositPaidMinor: order.paidMinor,
    balanceDueMinor: order.balanceDueMinor,
    cancellationWindowHours,
    cancellationCutoffAt,
  };
}

function paymentInstrument(metadata: Prisma.JsonValue | null): string | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return null;
  }

  const instrument = (metadata as Record<string, unknown>).instrument;
  return typeof instrument === "string" ? instrument : null;
}

export function toPaymentSummary(
  row: PublicOrderRow["payments"][number] | null | undefined,
  order: Pick<
    PublicOrderRow,
    "totalMinor" | "paidMinor" | "balanceDueMinor" | "giftCardMinor"
  >,
): PublicOrderDetailDto["payment"] {
  if (!row) return null;

  return {
    method:
      row.gateway === "pay_at_pickup"
        ? "pay_at_pickup"
        : row.gateway === "cod"
          ? "cod"
          : "online",
    status: "pending",
    amountMinor: row.amountMinor,
    paidMinor: order.paidMinor,
    balanceDueMinor: order.balanceDueMinor,
    instrument: paymentInstrument(row.metadata),
    giftCardMinor: order.giftCardMinor,
  };
}

function cancellationReasonFromStatusLogs(
  statusLogs: PublicOrderRow["statusLogs"],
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

function toPublicOrderDetail(row: PublicOrderRow): PublicOrderDetailDto {
  return {
    publicId: row.publicId,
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
      feeMinor: row.feeMinor,
      discountMinor: row.discountMinor,
      donationMinor: row.donationMinor,
      giftCardMinor: row.giftCardMinor,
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

function toPublicOrderTimeline(
  row: PublicOrderEventsRow,
): PublicOrderTimelineDto {
  return {
    publicId: row.publicId,
    events: row.statusLogs.map((event) => ({
      id: event.id,
      status: event.status as PublicCustomerOrderStatus,
      note: event.note,
      createdAt: toIso(event.createdAt),
    })),
  };
}

function toGuestTrackedOrderSummary(
  row: GuestTrackedOrderRow,
): PublicGuestTrackedOrderListDto["orders"][number] {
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
    trackingUrl: `/orders/${row.publicId}`,
    prepEtaMinutes: row.prepEtaMinutes,
    preOrder: toPreOrderSummary(row.preOrder, row),
  };
}

function isInsideCancellationWindow(input: {
  now: Date;
  scheduledFor: Date;
  windowHours: number | null | undefined;
}): boolean {
  if (input.windowHours == null) return false;

  const cutoff = new Date(
    input.scheduledFor.getTime() - input.windowHours * 60 * 60 * 1000,
  );
  return input.now >= cutoff;
}

function cancellationMessage(input: {
  refundEligibleMinor: number;
  refundStatus: PublicOrderCancelDto["refundStatus"];
}) {
  if (input.refundStatus === "pending") {
    return "Preorder cancelled. Eligible refunds have been queued for processing.";
  }
  if (input.refundStatus === "non_refundable") {
    return "Preorder cancelled inside the cancellation window. Paid amounts are non-refundable.";
  }

  return "Preorder cancelled.";
}

function snapshotInlineDeliveryAddress(
  body: PublicOrderCreateRequest,
): OrderAddressSnapshot {
  if (body.fulfillmentType !== "delivery") {
    return {
      savedAddressId: null,
      deliveryRecipient: null,
      deliveryPhone: null,
      addressLine1: null,
      addressLine2: null,
      locality: null,
      city: null,
      state: null,
      countryCode: null,
      postalCode: null,
      latitude: null,
      longitude: null,
      deliveryInstructions: null,
    };
  }

  return {
    savedAddressId: null,
    deliveryRecipient: body.customer.name,
    deliveryPhone: body.customer.phone,
    addressLine1: body.deliveryAddress?.line1 ?? null,
    addressLine2: body.deliveryAddress?.line2 ?? null,
    locality: null,
    city: body.deliveryAddress?.city ?? null,
    state: null,
    countryCode: null,
    postalCode: body.deliveryAddress?.postalCode ?? null,
    latitude: body.latitude ?? null,
    longitude: body.longitude ?? null,
    deliveryInstructions: body.deliveryAddress?.instructions ?? null,
  };
}

function snapshotSavedAddress(
  address: SavedAddressForOrder,
): OrderAddressSnapshot {
  return {
    savedAddressId: address.id,
    deliveryRecipient: address.recipientName,
    deliveryPhone: address.phone,
    addressLine1: address.addressLine1,
    addressLine2: address.addressLine2,
    locality: address.locality,
    city: address.city,
    state: address.state,
    countryCode: address.countryCode,
    postalCode: address.postalCode,
    latitude: decimalToNumber(address.latitude),
    longitude: decimalToNumber(address.longitude),
    deliveryInstructions: address.deliveryInstructions,
  };
}

function inlineSavedAddressLabel(body: PublicOrderCreateRequest): string {
  return body.deliveryAddress?.line1.slice(0, 80) ?? "Delivery address";
}

async function persistInlineSavedAddressForOrder(input: {
  tx: SavedAddressTransaction;
  market: Market;
  body: PublicOrderCreateRequest;
  authorization?: AuthorizationContext | null;
  addressSnapshot: OrderAddressSnapshot;
}): Promise<OrderAddressSnapshot> {
  const { tx, market, body, authorization, addressSnapshot } = input;

  if (
    !authorization ||
    body.fulfillmentType !== "delivery" ||
    body.savedAddressId ||
    !body.deliveryAddress
  ) {
    return addressSnapshot;
  }

  const existingAddress = await tx.savedAddress.findFirst({
    where: {
      userId: authorization.user.id,
      market,
      isActive: true,
      deletedAt: null,
    },
    select: { id: true },
  });
  const countryCode = countryCodeForMarket(market);
  const savedAddress = await tx.savedAddress.create({
    data: {
      userId: authorization.user.id,
      market,
      label: inlineSavedAddressLabel(body),
      recipientName: body.customer.name,
      phone: body.customer.phone,
      addressLine1: body.deliveryAddress.line1,
      addressLine2: body.deliveryAddress.line2 ?? null,
      locality: null,
      city: body.deliveryAddress.city,
      state: null,
      countryCode,
      postalCode: body.deliveryAddress.postalCode,
      latitude: body.latitude ?? null,
      longitude: body.longitude ?? null,
      deliveryInstructions: body.deliveryAddress.instructions ?? null,
      isDefault: !existingAddress,
      isActive: true,
    },
    select: { id: true },
  });

  return {
    ...addressSnapshot,
    savedAddressId: savedAddress.id,
    countryCode,
  };
}

export async function resolveSavedAddressForOrder(input: {
  market: Market;
  savedAddressId: string | undefined;
  authorization?: AuthorizationContext | null;
}): Promise<SavedAddressForOrder | null> {
  if (!input.savedAddressId) return null;

  if (!input.authorization) {
    throw new ValidationError(
      "Saved address checkout requires a signed-in account.",
      [
        {
          path: "savedAddressId",
          message: "Sign in to use a saved address.",
        },
      ],
    );
  }

  const address = await prisma.savedAddress.findFirst({
    where: {
      id: input.savedAddressId,
      userId: input.authorization.user.id,
      market: input.market,
      isActive: true,
      deletedAt: null,
    },
  });

  if (!address) {
    throw new NotFoundError("Saved address not found.");
  }

  return address;
}

export function orderRequestWithSavedAddress(
  body: PublicOrderCreateRequest,
  address: SavedAddressForOrder | null,
): PublicOrderCreateRequest {
  if (!address) return body;

  return {
    ...body,
    deliveryAddress: {
      line1: address.addressLine1,
      line2: address.addressLine2,
      city: address.city ?? "",
      postalCode: address.postalCode,
      instructions: address.deliveryInstructions,
    },
    latitude: decimalToNumber(address.latitude) ?? undefined,
    longitude: decimalToNumber(address.longitude) ?? undefined,
  };
}

async function loadOrderSnapshotMenuItems(
  menuItemIds: string[],
): Promise<Map<string, OrderSnapshotMenuItem>> {
  const rows = await prisma.menuItem.findMany({
    where: { id: { in: menuItemIds } },
    include: { brand: true, category: true, kitchen: true },
  });

  return new Map(rows.map((row) => [row.id, row]));
}

function noteByMenuItemId(
  body: PublicOrderCreateRequest,
): Map<string, string | null> {
  const notes = new Map<string, string | null>();

  for (const item of body.items) {
    notes.set(item.menuItemId, item.note ?? notes.get(item.menuItemId) ?? null);
  }

  return notes;
}

function parseOrderFulfillmentDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

type PreOrderBookingSnapshot = {
  slotId: string;
  mode: "advance" | "pay_later";
  scheduledFor: Date;
  fulfillmentDate: Date;
  advanceDueMinor: number;
  amendmentCutoffAt: Date | null;
};

function paidMinorForQuote(
  quote: Awaited<ReturnType<typeof quoteCheckoutForOrder>>,
  paymentMethod: PublicOrderCreateRequest["paymentMethod"],
  confirmedOnlinePaymentAmountMinor = 0,
): number {
  if (paymentMethod === "online") {
    return quote.totals.giftCardMinor + confirmedOnlinePaymentAmountMinor;
  }

  return quote.preOrder?.paidMinor ?? quote.totals.giftCardMinor;
}

function initialBalanceDueMinorForQuote(
  quote: Awaited<ReturnType<typeof quoteCheckoutForOrder>>,
  paymentMethod: PublicOrderCreateRequest["paymentMethod"],
  confirmedOnlinePaymentAmountMinor = 0,
): number {
  if (paymentMethod === "online") {
    return Math.max(
      0,
      quote.totals.totalMinor -
        quote.totals.giftCardMinor -
        confirmedOnlinePaymentAmountMinor,
    );
  }

  return quote.totals.balanceDueMinor;
}

function paymentAmountMinorForResponse(
  quote: Awaited<ReturnType<typeof quoteCheckoutForOrder>>,
): number {
  return quote.preOrder?.payNowMinor ?? quote.totals.balanceDueMinor;
}

function paymentSnapshotForQuote(input: {
  quote: Awaited<ReturnType<typeof quoteCheckoutForOrder>>;
  paymentMethod: PublicOrderCreateRequest["paymentMethod"];
  confirmedOnlinePayment?: ConfirmedOnlinePaymentInput;
}): Prisma.PaymentCreateWithoutOrderInput {
  const { quote, paymentMethod, confirmedOnlinePayment } = input;
  const preOrder = quote.preOrder;

  if (!preOrder) {
    return {
      type: "full",
      status: confirmedOnlinePayment ? "completed" : "pending",
      gateway: confirmedOnlinePayment?.provider ?? paymentMethod,
      amountMinor: confirmedOnlinePayment?.amountMinor ?? quote.totals.balanceDueMinor,
      currencyCode: quote.currencyCode,
      gatewayReference: confirmedOnlinePayment?.providerRef,
      externalReference: confirmedOnlinePayment?.eventId,
      paidAt: confirmedOnlinePayment ? new Date() : undefined,
      metadata: {
        method: paymentMethod,
        ...(confirmedOnlinePayment?.instrument
          ? { instrument: confirmedOnlinePayment.instrument }
          : {}),
      },
    };
  }

  return {
    type: preOrder.mode === "advance" ? "advance" : "remaining",
    status: confirmedOnlinePayment ? "completed" : "pending",
    gateway: confirmedOnlinePayment?.provider ?? paymentMethod,
    amountMinor:
      confirmedOnlinePayment?.amountMinor ??
      (preOrder.mode === "advance"
        ? preOrder.payNowMinor
        : preOrder.balanceDueMinor),
    currencyCode: quote.currencyCode,
    gatewayReference: confirmedOnlinePayment?.providerRef,
    externalReference: confirmedOnlinePayment?.eventId,
    paidAt: confirmedOnlinePayment ? new Date() : undefined,
    metadata: {
      method: paymentMethod,
      orderTiming: "pre_order",
      preOrderMode: preOrder.mode,
      payNowMinor: preOrder.payNowMinor,
      balanceDueMinor: preOrder.balanceDueMinor,
      ...(confirmedOnlinePayment?.instrument
        ? { instrument: confirmedOnlinePayment.instrument }
        : {}),
    },
  };
}

type ConfirmedOnlinePaymentInput = {
  provider: string;
  providerRef: string;
  eventId: string;
  amountMinor: number;
  instrument?: string | null;
};

async function confirmPreOrderBooking(input: {
  tx: Prisma.TransactionClient;
  market: Market;
  body: PublicOrderCreateRequest;
  quote: Awaited<ReturnType<typeof quoteCheckoutForOrder>>;
}): Promise<PreOrderBookingSnapshot | null> {
  const { tx, market, body, quote } = input;
  const preOrder = quote.preOrder;

  if (body.orderTiming !== "pre_order") return null;

  if (!preOrder || !body.preOrderMode || !body.fulfillmentDate) {
    throw new ValidationError("Preorder checkout details are incomplete.", [
      {
        path: "orderTiming",
        message: "Preorder booking requires a slot, mode, and fulfilment date.",
      },
    ]);
  }

  const slot = await tx.preOrderSlot.findFirst({
    where: {
      id: preOrder.slotId,
      outletId: quote.outlet.id,
      fulfillmentDate: parseOrderFulfillmentDate(body.fulfillmentDate),
      isActive: true,
      outlet: {
        market,
        isActive: true,
      },
    },
    select: {
      id: true,
      fulfillmentDate: true,
      orderCutoffAt: true,
      amendmentCutoffAt: true,
      advanceCapacity: true,
      payLaterCapacity: true,
    },
  });

  if (!slot) {
    throw new ValidationError(
      "Selected preorder slot is no longer available.",
      [
        {
          path: "preOrderSlotId",
          message: "Selected preorder slot is no longer available.",
        },
      ],
    );
  }

  if (slot.orderCutoffAt && slot.orderCutoffAt <= new Date()) {
    throw new ValidationError(
      "Selected preorder slot booking cutoff has passed.",
      [
        {
          path: "preOrderSlotId",
          message: "Selected preorder slot booking cutoff has passed.",
        },
      ],
    );
  }

  const capacity =
    body.preOrderMode === "advance"
      ? slot.advanceCapacity
      : slot.payLaterCapacity;
  if (capacity !== null) {
    const booked = await tx.preOrder.count({
      where: {
        slotId: slot.id,
        mode: body.preOrderMode,
        cancelledAt: null,
        order: { cancelledAt: null },
      },
    });

    if (booked >= capacity) {
      throw new ValidationError("Selected preorder slot is fully booked.", [
        {
          path: "preOrderSlotId",
          message: "Selected preorder slot is fully booked.",
        },
      ]);
    }
  }

  return {
    slotId: slot.id,
    mode: body.preOrderMode,
    scheduledFor: slot.fulfillmentDate,
    fulfillmentDate: slot.fulfillmentDate,
    advanceDueMinor: body.preOrderMode === "advance" ? preOrder.payNowMinor : 0,
    amendmentCutoffAt: slot.amendmentCutoffAt,
  };
}

export async function createCustomerOrder(input: {
  market: Market;
  body: PublicOrderCreateRequest;
  idempotencyKey: string;
  authorization?: AuthorizationContext | null;
  confirmedOnlinePayment?: ConfirmedOnlinePaymentInput;
}): Promise<PublicOrderCreateDto> {
  const { market, body, idempotencyKey, authorization, confirmedOnlinePayment } =
    input;

  if (body.orderTiming === "pre_order" && !authorization) {
    throw new AuthenticationError("Sign in to place a pre-order.");
  }

  const requestHash = hashOrderRequest(market, body);
  const existingKey = await prisma.orderIdempotencyKey.findUnique({
    where: { market_key: { market, key: idempotencyKey } },
  });

  if (existingKey) {
    const now = new Date();

    if (existingKey.expiresAt <= now) {
      await prisma.orderIdempotencyKey.deleteMany({
        where: {
          market,
          key: idempotencyKey,
          expiresAt: { lte: now },
        },
      });
    } else {
      if (existingKey.requestHash !== requestHash) {
        throw new ConflictError(
          "Idempotency-Key was already used with a different request.",
        );
      }

      if (existingKey.responseJson) {
        return existingKey.responseJson as PublicOrderCreateDto;
      }

      throw new ConflictError(
        "An order is already being created for this Idempotency-Key.",
      );
    }
  }

  const savedAddress = await resolveSavedAddressForOrder({
    market,
    savedAddressId: body.savedAddressId,
    authorization,
  });
  const addressSnapshot = savedAddress
    ? snapshotSavedAddress(savedAddress)
    : snapshotInlineDeliveryAddress(body);
  const quoteBody = orderRequestWithSavedAddress(body, savedAddress);
  const quote = await quoteCheckoutForOrder(market, quoteBody, {
    userId: authorization?.user.id ?? null,
  });

  if (!quote.canPlaceOrder) {
    throw new ValidationError("Order cannot be placed with the current cart.", [
      ...quote.cart.unavailableItems.map((item) => ({
        path: `items.${item.menuItemId}`,
        message: item.reason,
      })),
      ...quote.warnings.map((message) => ({ path: "checkout", message })),
    ]);
  }

  assertPaymentMethodAllowed({
    settings: quote.outlet.paymentSettings,
    method: body.paymentMethod,
    fulfillmentType: body.fulfillmentType,
    isGuest: !authorization,
  });

  if (
    body.paymentMethod === "online" &&
    paymentAmountMinorForResponse(quote) > 0 &&
    !confirmedOnlinePayment
  ) {
    throw new ValidationError(
      "Online orders are placed only after payment is confirmed.",
      [
        {
          path: "paymentMethod",
          message: "Create an online payment intent before placing this order.",
        },
      ],
    );
  }

  const menuItemIds = quote.cart.lines.map((line) => line.menuItemId);
  const snapshotItems = await loadOrderSnapshotMenuItems(menuItemIds);
  const notes = noteByMenuItemId(body);

  if (snapshotItems.size !== menuItemIds.length) {
    throw new ValidationError(
      "One or more cart items are no longer available.",
    );
  }

  const result = await prisma.$transaction(
    async (tx) => {
      await tx.orderIdempotencyKey.create({
        data: {
          market,
          key: idempotencyKey,
          requestHash,
          expiresAt: idempotencyExpiry(),
        },
      });

      const persistedAddressSnapshot = await persistInlineSavedAddressForOrder({
        tx,
        market,
        body,
        authorization,
        addressSnapshot,
      });

      if (quote.appliedCoupon) {
        await assertCouponUsageAvailableForOrder({
          tx,
          promoCodeId: quote.appliedCoupon.promoCodeId,
          userId: authorization?.user.id ?? null,
        });
      }

      const preOrderBooking = await confirmPreOrderBooking({
        tx,
        market,
        body,
        quote,
      });
      const paidMinor = paidMinorForQuote(
        quote,
        body.paymentMethod,
        confirmedOnlinePayment?.amountMinor,
      );
      const balanceDueMinor = initialBalanceDueMinorForQuote(
        quote,
        body.paymentMethod,
        confirmedOnlinePayment?.amountMinor,
      );
      const paymentSnapshot = paymentSnapshotForQuote({
        quote,
        paymentMethod: body.paymentMethod,
        confirmedOnlinePayment,
      });

      const order = await tx.order.create({
        data: {
          userId: authorization?.user.id ?? null,
          outletId: quote.outlet.id,
          promoCodeId: quote.appliedCoupon?.promoCodeId ?? null,
          deliveryZoneId:
            body.fulfillmentType === "delivery"
              ? (quote.serviceability?.zone?.id ?? null)
              : null,
          savedAddressId: persistedAddressSnapshot.savedAddressId,
          market,
          source: "customer_web",
          status: "placed",
          fulfillmentType: body.fulfillmentType,
          isGuest: !authorization,
          currencyCode: quote.currencyCode,
          customerName: body.customer.name,
          customerEmail: body.customer.email,
          customerPhone: body.customer.phone,
          customerNote: body.customerNote ?? null,
          scheduledFor: preOrderBooking?.scheduledFor ?? null,
          deliveryRecipient: persistedAddressSnapshot.deliveryRecipient,
          deliveryPhone: persistedAddressSnapshot.deliveryPhone,
          addressLine1: persistedAddressSnapshot.addressLine1,
          addressLine2: persistedAddressSnapshot.addressLine2,
          locality: persistedAddressSnapshot.locality,
          city: persistedAddressSnapshot.city,
          state: persistedAddressSnapshot.state,
          countryCode: persistedAddressSnapshot.countryCode,
          postalCode: persistedAddressSnapshot.postalCode,
          latitude: persistedAddressSnapshot.latitude,
          longitude: persistedAddressSnapshot.longitude,
          deliveryInstructions: persistedAddressSnapshot.deliveryInstructions,
          subtotalMinor: quote.totals.subtotalMinor,
          deliveryFeeMinor: quote.totals.deliveryFeeMinor,
          taxMinor: quote.totals.taxMinor,
          feeMinor: quote.totals.feeMinor,
          discountMinor: quote.totals.discountMinor,
          donationMinor: quote.totals.donationMinor,
          totalMinor: quote.totals.totalMinor,
          giftCardMinor: quote.totals.giftCardMinor,
          paidMinor,
          balanceDueMinor,
          items: {
            create: quote.cart.lines.map((line, index) => {
              const snapshot = snapshotItems.get(line.menuItemId)!;

              return {
                menuItemId: snapshot.id,
                categoryId: snapshot.categoryId,
                brandId: snapshot.brandId,
                kitchenId: snapshot.kitchenId,
                sku: snapshot.sku,
                brandName: snapshot.brand.name,
                categoryName: snapshot.category.name,
                itemName: snapshot.name,
                description: snapshot.description,
                quantity: line.quantity,
                unitPriceMinor: line.unitPriceMinor,
                lineTotalMinor: line.lineTotalMinor,
                note: notes.get(line.menuItemId) ?? null,
                sortOrder: index,
                status: "pending",
              };
            }),
          },
          adjustments: {
            create: quote.orderAdjustmentSnapshots.map((adjustment) => ({
              pricingRuleId: adjustment.pricingRuleId,
              kind: adjustment.kind,
              code: adjustment.code,
              name: adjustment.name,
              calculationType: adjustment.calculationType,
              rateBps: adjustment.rateBps,
              amountMinor: adjustment.amountMinor,
              taxableAmountMinor: adjustment.taxableAmountMinor,
              currencyCode: adjustment.currencyCode,
            })),
          },
          statusLogs: {
            create: {
              status: "placed",
              actorUserId: authorization?.user.id ?? null,
              note: authorization ? "Customer order placed." : "Guest order placed.",
              metadata: {
                source: authorization ? "account_checkout" : "guest_checkout",
                paymentMethod: body.paymentMethod,
              },
            },
          },
          payments: {
            create: paymentSnapshot,
          },
          preOrder: preOrderBooking
            ? {
                create: {
                  slotId: preOrderBooking.slotId,
                  mode: preOrderBooking.mode,
                  fulfillmentDate: preOrderBooking.fulfillmentDate,
                  advanceDueMinor: preOrderBooking.advanceDueMinor,
                  amendmentCutoffAt: preOrderBooking.amendmentCutoffAt,
                },
              }
            : undefined,
          promoUsage: quote.appliedCoupon
            ? {
                create: {
                  promoCodeId: quote.appliedCoupon.promoCodeId,
                  userId: authorization?.user.id ?? null,
                  discountMinor: quote.appliedCoupon.discountMinor,
                },
              }
            : undefined,
        },
        select: { id: true, publicId: true },
      });

      const giftCardRedemptions = await redeemGiftCardForOrder({
        tx,
        market,
        currencyCode: quote.currencyCode,
        orderId: order.id,
        actorUserId: authorization?.user.id ?? null,
        totalMinor: quote.totals.totalMinor,
        giftCardCode:
          quote.totals.giftCardMinor > 0 ? quoteBody.giftCardCode : undefined,
        giftCardCodes:
          quote.totals.giftCardMinor > 0 ? quoteBody.giftCardCodes : undefined,
      });

      const dto = responseForOrder({
        publicId: order.publicId,
        currencyCode: quote.currencyCode,
        fulfillmentType: body.fulfillmentType,
        totals: quote.totals,
        paymentMethod: body.paymentMethod,
        paymentAmountMinor: paymentAmountMinorForResponse(quote),
        paidMinor,
        balanceDueMinor,
      });

      await tx.orderIdempotencyKey.update({
        where: { market_key: { market, key: idempotencyKey } },
        data: {
          orderId: order.id,
          responseJson: dto as unknown as Prisma.InputJsonValue,
        },
      });

      return { dto, giftCardRedemptions, orderId: order.id };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );

  void notifyOrderPlaced({ market, publicId: result.dto.publicId });

  for (const giftCardRedemption of result.giftCardRedemptions) {
    void notifyGiftCardRedeemed({
      market,
      giftCardId: giftCardRedemption.giftCardId,
      orderId: result.orderId,
      amountMinor: giftCardRedemption.amountMinor,
      balanceAfterMinor: giftCardRedemption.balanceAfterMinor,
    });
  }

  return result.dto;
}

export async function getPublicOrderDetail(input: {
  market: Market;
  publicId: string;
  authorization?: AuthorizationContext | null;
  cookieHeader?: string;
}): Promise<PublicOrderDetailDto> {
  const order = await prisma.order.findFirst({
    where: { market: input.market, publicId: input.publicId },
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

  if (!order) {
    throw new NotFoundError("Order not found.");
  }

  requireOrderAccess({
    order,
    authorization: input.authorization,
    cookieHeader: input.cookieHeader,
  });

  return toPublicOrderDetail(order);
}

export async function listGuestTrackedOrders(input: {
  market: Market;
  cookieHeader?: string;
}): Promise<PublicGuestTrackedOrderListDto> {
  const publicIds = Array.from(
    readGuestTrackingTokens(input.cookieHeader).entries(),
  )
    .filter(([publicId, token]) => verifyGuestTrackingToken(publicId, token))
    .map(([publicId]) => publicId);

  if (publicIds.length === 0) {
    return { orders: [] };
  }

  const rows = await prisma.order.findMany({
    where: {
      market: input.market,
      isGuest: true,
      publicId: { in: publicIds },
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
    take: maxGuestTrackedOrders,
  });

  return { orders: rows.map(toGuestTrackedOrderSummary) };
}

export async function getPublicOrderTimeline(input: {
  market: Market;
  publicId: string;
  authorization?: AuthorizationContext | null;
  cookieHeader?: string;
}): Promise<PublicOrderTimelineDto> {
  const order = await prisma.order.findFirst({
    where: { market: input.market, publicId: input.publicId },
    include: {
      statusLogs: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!order) {
    throw new NotFoundError("Order not found.");
  }

  requireOrderAccess({
    order,
    authorization: input.authorization,
    cookieHeader: input.cookieHeader,
  });

  return toPublicOrderTimeline(order);
}

export async function cancelPublicPreOrder(input: {
  market: Market;
  publicId: string;
  body: PublicOrderCancelRequest;
  authorization?: AuthorizationContext | null;
  cookieHeader?: string;
}): Promise<PublicOrderCancelDto> {
  const now = new Date();
  const order = await prisma.order.findFirst({
    where: { market: input.market, publicId: input.publicId },
    include: {
      preOrder: {
        include: {
          slot: { select: { cancellationWindowHours: true } },
        },
      },
      payments: {
        include: { refunds: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!order) {
    throw new NotFoundError("Order not found.");
  }

  requireOrderAccess({
    order,
    authorization: input.authorization,
    cookieHeader: input.cookieHeader,
  });

  if (!order.preOrder) {
    throw new ConflictError(
      "Only preorders can be cancelled through this endpoint.",
    );
  }

  if (!["placed", "confirmed"].includes(order.status)) {
    throw new ConflictError(
      "This preorder can no longer be cancelled by the customer.",
    );
  }

  const refundablePayments = getRefundablePaymentRequests(order.payments);
  const refundEligibleMinor = refundablePayments.reduce(
    (total, entry) => total + entry.amountMinor,
    0,
  );
  const scheduledFor = order.scheduledFor ?? order.preOrder.fulfillmentDate;
  const insideWindow = isInsideCancellationWindow({
    now,
    scheduledFor,
    windowHours: order.preOrder.slot?.cancellationWindowHours,
  });
  const refundStatus: PublicOrderCancelDto["refundStatus"] =
    refundEligibleMinor > 0
      ? insideWindow
        ? "non_refundable"
        : "pending"
      : "none";
  const releaseSlot = refundStatus !== "non_refundable";
  const message = cancellationMessage({ refundEligibleMinor, refundStatus });

  await prisma.$transaction(async (tx) => {
    const cancelled = await tx.order.updateMany({
      where: { id: order.id, status: { not: "cancelled" } },
      data: {
        status: "cancelled",
        cancelledAt: releaseSlot ? now : null,
      },
    });

    if (cancelled.count !== 1) {
      throw new ConflictError("Order has already been cancelled.");
    }

    await tx.orderStatusLog.create({
      data: {
        orderId: order.id,
        actorUserId: input.authorization?.user.id ?? null,
        status: "cancelled",
        note: input.body.reason ?? message,
        metadata: {
          source: "customer_preorder_cancellation",
          refundStatus,
          refundEligibleMinor,
          slotReleased: releaseSlot,
        },
      },
    });

    if (releaseSlot) {
      await tx.preOrder.update({
        where: { orderId: order.id },
        data: { cancelledAt: now },
      });
    }

    if (refundStatus === "pending") {
      await createOrderRefundRequests({
        tx,
        orderId: order.id,
        payments: order.payments,
        actorUserId: input.authorization?.user.id ?? null,
        reason:
          input.body.reason ??
          "Customer cancelled preorder outside cancellation window.",
        source: "customer_preorder_cancellation",
      });
    }
  });

  void notifyPreorderCancelled({
    market: input.market,
    orderId: order.id,
    reason: input.body.reason ?? null,
    refundStatus,
  });

  return {
    publicId: order.publicId,
    status: "cancelled",
    cancelledAt: now.toISOString(),
    refundEligibleMinor: refundStatus === "pending" ? refundEligibleMinor : 0,
    refundStatus,
    message,
  };
}
