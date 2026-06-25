import { Prisma, prisma, type Market } from "@repo/db";
import type {
  AdminRefundDetailDto,
  AdminRefundListDto,
  AdminRefundListItemDto,
  AdminRefundListQuery,
  OrderRefundLineDto,
} from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { resolveAdminOutletId } from "@/modules/admin/catalog/helpers.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { refundMethodForPayment } from "@/modules/payment/refunds.service.js";

function displayReference(publicId: string): string {
  return `#${publicId.slice(-6).toUpperCase()}`;
}

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function refundSearchWhere(search: string | undefined): Prisma.RefundWhereInput {
  if (!search) return {};

  const idSearch = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    search,
  )
    ? [{ id: { equals: search } }]
    : [];

  return {
    OR: [
      ...idSearch,
      { gatewayReference: { contains: search, mode: Prisma.QueryMode.insensitive } },
      { order: { publicId: { contains: search, mode: Prisma.QueryMode.insensitive } } },
      { order: { customerName: { contains: search, mode: Prisma.QueryMode.insensitive } } },
      { order: { customerEmail: { contains: search, mode: Prisma.QueryMode.insensitive } } },
    ],
  };
}

function refundDateWhere(query: AdminRefundListQuery): Prisma.RefundWhereInput {
  if (!query.from && !query.to) return {};

  return {
    createdAt: {
      ...(query.from ? { gte: new Date(query.from) } : {}),
      ...(query.to ? { lte: new Date(query.to) } : {}),
    },
  };
}

const refundInclude = {
  payment: true,
  order: {
    include: {
      outlet: { select: { id: true, code: true, name: true } },
    },
  },
} satisfies Prisma.RefundInclude;

type AdminRefundRow = Prisma.RefundGetPayload<{ include: typeof refundInclude }>;

function toRefundLine(row: AdminRefundRow): OrderRefundLineDto {
  return {
    id: row.id,
    orderId: row.orderId,
    orderPublicId: row.order.publicId,
    paymentId: row.paymentId,
    method: refundMethodForPayment(row.payment),
    gateway: row.payment.gateway,
    status: row.status,
    amountMinor: row.amountMinor,
    currencyCode: row.payment.currencyCode || row.order.currencyCode,
    reason: row.reason,
    gatewayReference: row.gatewayReference,
    failureMessage: row.failureMessage,
    createdAt: row.createdAt.toISOString(),
    processedAt: toIso(row.processedAt),
  };
}

function toListItemDto(row: AdminRefundRow): AdminRefundListItemDto {
  return {
    ...toRefundLine(row),
    orderDisplayReference: displayReference(row.order.publicId),
    customerName: row.order.customerName,
    customerEmail: row.order.customerEmail,
    outlet: row.order.outlet,
  };
}

function adminOutletId(authorization: AuthorizationContext): string {
  return resolveAdminOutletId(authorization);
}

export async function listAdminRefunds(input: {
  authorization: AuthorizationContext;
  market: Market;
  query: AdminRefundListQuery;
}): Promise<AdminRefundListDto> {
  const outletId = adminOutletId(input.authorization);
  const where: Prisma.RefundWhereInput = {
    ...(input.query.status === "all" ? {} : { status: input.query.status }),
    ...refundSearchWhere(input.query.search),
    ...refundDateWhere(input.query),
    order: { market: input.market, outletId },
  };

  const [total, rows] = await Promise.all([
    prisma.refund.count({ where }),
    prisma.refund.findMany({
      where,
      include: refundInclude,
      orderBy: { createdAt: "desc" },
      skip: (input.query.page - 1) * input.query.pageSize,
      take: input.query.pageSize,
    }),
  ]);

  return {
    page: input.query.page,
    pageSize: input.query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / input.query.pageSize)),
    refunds: rows.map(toListItemDto),
  };
}

export async function getAdminRefundDetail(input: {
  authorization: AuthorizationContext;
  market: Market;
  refundId: string;
}): Promise<AdminRefundDetailDto> {
  const outletId = adminOutletId(input.authorization);
  const refund = await prisma.refund.findFirst({
    where: {
      id: input.refundId,
      order: { market: input.market, outletId },
    },
    include: refundInclude,
  });

  if (!refund) {
    throw new NotFoundError("Refund not found for this outlet.");
  }

  const auditEvents = await prisma.auditLog.findMany({
    where: {
      entityType: "Refund",
      entityId: refund.id,
      market: input.market,
      outletId,
    },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return {
    ...toListItemDto(refund),
    paymentGatewayReference: refund.payment.gatewayReference,
    paymentExternalReference: refund.payment.externalReference,
    failureCode: refund.failureCode,
    attemptCount: refund.attemptCount,
    lastAttemptAt: toIso(refund.lastAttemptAt),
    nextAttemptAt: toIso(refund.nextAttemptAt),
    idempotencyKey: refund.idempotencyKey,
    retryable: refund.status === "failed",
    auditEvents: auditEvents.map((event) => ({
      id: event.id,
      action: event.action,
      actorUserId: event.actorUserId,
      requestId: event.requestId,
      createdAt: event.createdAt.toISOString(),
    })),
  };
}

export async function retryAdminRefund(input: {
  authorization: AuthorizationContext;
  market: Market;
  refundId: string;
  requestId?: string;
}): Promise<AdminRefundDetailDto> {
  const outletId = adminOutletId(input.authorization);
  const refund = await prisma.refund.findFirst({
    where: {
      id: input.refundId,
      order: { market: input.market, outletId },
    },
    select: { id: true, status: true },
  });

  if (!refund) {
    throw new NotFoundError("Refund not found for this outlet.");
  }

  if (refund.status !== "failed") {
    throw new ConflictError("Only failed refunds can be retried.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.refund.update({
      where: { id: refund.id },
      data: {
        status: "pending",
        failureCode: null,
        failureMessage: null,
        attemptCount: 0,
        lastAttemptAt: null,
        nextAttemptAt: null,
        lockedAt: null,
        lockToken: null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorUserId: input.authorization.user.id,
        actorType: "user",
        outletId,
        market: input.market,
        module: "refunds",
        action: "RETRY_REFUND",
        entityType: "Refund",
        entityId: refund.id,
        requestId: input.requestId ?? null,
        payload: { previousStatus: "failed" },
      },
    });
  });

  return getAdminRefundDetail(input);
}
