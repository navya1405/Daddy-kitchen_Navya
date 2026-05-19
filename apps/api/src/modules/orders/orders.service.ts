import { createHmac, createHash, timingSafeEqual } from "node:crypto";

import { readEnv } from "@repo/config";
import { Prisma, prisma, type Market } from "@repo/db";
import type {
  PublicCustomerOrderStatus,
  PublicOrderDetailDto,
  PublicOrderTimelineDto,
  PublicOrderCreateDto,
  PublicOrderCreateRequest,
} from "@repo/shared";
import type { CookieOptions } from "express";

import { ConflictError } from "@/errors/conflict-error.js";
import { ForbiddenError } from "@/errors/forbidden-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import { quoteCheckoutForOrder } from "@/modules/checkout/checkout.service.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";

const idempotencyTtlHours = 24;
const guestTrackingCookieDays = 7;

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
    payments: { orderBy: { createdAt: "asc" }; take: 1 };
  };
}>;

type PublicOrderEventsRow = Prisma.OrderGetPayload<{
  include: { statusLogs: { orderBy: { createdAt: "asc" } } };
}>;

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

function hashOrderRequest(market: Market, body: PublicOrderCreateRequest): string {
  return createHash("sha256")
    .update(stableStringify({ market, body }))
    .digest("hex");
}

function idempotencyExpiry(): Date {
  return new Date(Date.now() + idempotencyTtlHours * 60 * 60 * 1000);
}

function guestTrackingCookieName(publicId: string): string {
  return `dk_order_tracking_${publicId}`;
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

function verifyGuestTrackingToken(publicId: string, token: string | null): boolean {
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

function readCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const [rawName, ...rawValue] = part.trim().split("=");
    if (rawName === name) {
      return decodeURIComponent(rawValue.join("="));
    }
  }

  return null;
}

function hasOrderAccess(input: {
  order: { publicId: string; userId: string | null; isGuest: boolean };
  authorization: AuthorizationContext | null | undefined;
  cookieHeader: string | undefined;
}): boolean {
  if (input.order.userId && input.authorization?.user.id === input.order.userId) {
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

function requireOrderAccess(input: Parameters<typeof hasOrderAccess>[0]) {
  if (!hasOrderAccess(input)) {
    throw new ForbiddenError("Order access requires the owner session or guest tracking token.");
  }
}

export function createGuestTrackingCookie(publicId: string): GuestTrackingCookie {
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
      amountMinor: input.totals.totalMinor,
      paidMinor: 0,
      balanceDueMinor: input.totals.totalMinor,
    },
    trackingUrl: `/orders/${input.publicId}`,
  };
}

function toIso(value: Date): string {
  return value.toISOString();
}

function toPaymentSummary(
  row: PublicOrderRow["payments"][number] | null | undefined,
  order: Pick<PublicOrderRow, "totalMinor" | "paidMinor" | "balanceDueMinor">,
): PublicOrderDetailDto["payment"] {
  if (!row) return null;

  return {
    method: row.gateway === "pay_at_pickup" ? "pay_at_pickup" : "cod",
    status: "pending",
    amountMinor: row.amountMinor,
    paidMinor: order.paidMinor,
    balanceDueMinor: order.balanceDueMinor,
  };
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
      totalMinor: row.totalMinor,
      paidMinor: row.paidMinor,
      balanceDueMinor: row.balanceDueMinor,
    },
    payment: toPaymentSummary(row.payments[0], row),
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
      brandName: item.brandName,
      categoryName: item.categoryName,
      quantity: item.quantity,
      unitPriceMinor: item.unitPriceMinor,
      lineTotalMinor: item.lineTotalMinor,
      note: item.note,
      kitchen: null,
    })),
    placedAt: toIso(row.placedAt),
  };
}

function toPublicOrderTimeline(row: PublicOrderEventsRow): PublicOrderTimelineDto {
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

async function loadOrderSnapshotMenuItems(
  menuItemIds: string[],
): Promise<Map<string, OrderSnapshotMenuItem>> {
  const rows = await prisma.menuItem.findMany({
    where: { id: { in: menuItemIds } },
    include: { brand: true, category: true, kitchen: true },
  });

  return new Map(rows.map((row) => [row.id, row]));
}

function noteByMenuItemId(body: PublicOrderCreateRequest): Map<string, string | null> {
  const notes = new Map<string, string | null>();

  for (const item of body.items) {
    notes.set(item.menuItemId, item.note ?? notes.get(item.menuItemId) ?? null);
  }

  return notes;
}

export async function createGuestOrder(
  market: Market,
  body: PublicOrderCreateRequest,
  idempotencyKey: string,
): Promise<PublicOrderCreateDto> {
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
        throw new ConflictError("Idempotency-Key was already used with a different request.");
      }

      if (existingKey.responseJson) {
        return existingKey.responseJson as PublicOrderCreateDto;
      }

      throw new ConflictError("An order is already being created for this Idempotency-Key.");
    }
  }

  const quote = await quoteCheckoutForOrder(market, body);

  if (!quote.canPlaceOrder) {
    throw new ValidationError("Order cannot be placed with the current cart.", [
      ...quote.cart.unavailableItems.map((item) => ({
        path: `items.${item.menuItemId}`,
        message: item.reason,
      })),
      ...quote.warnings.map((message) => ({ path: "checkout", message })),
    ]);
  }

  const menuItemIds = quote.cart.lines.map((line) => line.menuItemId);
  const snapshotItems = await loadOrderSnapshotMenuItems(menuItemIds);
  const notes = noteByMenuItemId(body);

  if (snapshotItems.size !== menuItemIds.length) {
    throw new ValidationError("One or more cart items are no longer available.");
  }

  const response = await prisma.$transaction(async (tx) => {
    await tx.orderIdempotencyKey.create({
      data: {
        market,
        key: idempotencyKey,
        requestHash,
        expiresAt: idempotencyExpiry(),
      },
    });

    const order = await tx.order.create({
      data: {
        userId: null,
        outletId: quote.outlet.id,
        deliveryZoneId:
          body.fulfillmentType === "delivery"
            ? (quote.serviceability?.zone?.id ?? null)
            : null,
        market,
        source: "customer_web",
        status: "placed",
        fulfillmentType: body.fulfillmentType,
        isGuest: true,
        currencyCode: quote.currencyCode,
        customerName: body.customer.name,
        customerEmail: body.customer.email,
        customerPhone: body.customer.phone,
        customerNote: body.customerNote ?? null,
        deliveryRecipient:
          body.fulfillmentType === "delivery" ? body.customer.name : null,
        deliveryPhone:
          body.fulfillmentType === "delivery" ? body.customer.phone : null,
        addressLine1: body.deliveryAddress?.line1 ?? null,
        addressLine2: body.deliveryAddress?.line2 ?? null,
        city: body.deliveryAddress?.city ?? null,
        postalCode: body.deliveryAddress?.postalCode ?? null,
        latitude: body.latitude ?? null,
        longitude: body.longitude ?? null,
        deliveryInstructions: body.deliveryAddress?.instructions ?? null,
        subtotalMinor: quote.totals.subtotalMinor,
        deliveryFeeMinor: quote.totals.deliveryFeeMinor,
        taxMinor: quote.totals.taxMinor,
        feeMinor: quote.totals.feeMinor,
        discountMinor: quote.totals.discountMinor,
        donationMinor: quote.totals.donationMinor,
        totalMinor: quote.totals.totalMinor,
        paidMinor: 0,
        balanceDueMinor: quote.totals.totalMinor,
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
            note: "Guest order placed.",
            metadata: { source: "guest_checkout" },
          },
        },
        payments: {
          create: {
            type: "full",
            status: "pending",
            gateway: body.paymentMethod,
            amountMinor: quote.totals.totalMinor,
            currencyCode: quote.currencyCode,
            metadata: { method: body.paymentMethod },
          },
        },
      },
      select: { id: true, publicId: true },
    });

    const dto = responseForOrder({
      publicId: order.publicId,
      currencyCode: quote.currencyCode,
      fulfillmentType: body.fulfillmentType,
      totals: quote.totals,
      paymentMethod: body.paymentMethod,
    });

    await tx.orderIdempotencyKey.update({
      where: { market_key: { market, key: idempotencyKey } },
      data: {
        orderId: order.id,
        responseJson: dto as unknown as Prisma.InputJsonValue,
      },
    });

    return dto;
  });

  return response;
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
      payments: { orderBy: { createdAt: "asc" }, take: 1 },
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
