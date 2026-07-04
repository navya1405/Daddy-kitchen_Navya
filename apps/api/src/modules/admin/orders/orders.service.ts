import { Prisma, prisma, type Market, type OrderStatus } from "@repo/db";
import type {
  AdminOrderAssignDeliveryRequest,
  AdminOrderCancelRequest,
  AdminOrderDeliveryPartnerDto,
  AdminOrderDetailDto,
  AdminOrderListDto,
  AdminOrderListItemDto,
  AdminOrderListQuery,
  AdminOrderStatusFilter,
  OrderRefundPreviewDto,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { resolveAdminOutletId } from "@/modules/admin/catalog/helpers.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { listDeliveryStaffAvailability } from "@/modules/delivery/delivery.service.js";
import { setKdsDeliveryAssignment } from "@/modules/kds/kds.service.js";
import { notifyOrderStatusChanged } from "@/modules/notifications/notification-events.js";
import {
  createOrderRefundRequests,
  getOrderRefundPreview,
  getRefundablePaymentRequests,
  toOrderRefundSummary,
} from "@/modules/payment/refunds.service.js";

// In-progress instant orders that still demand operator attention.
const LIVE_ORDER_STATUSES: OrderStatus[] = [
  "placed",
  "confirmed",
  "amended",
  "preparing",
  "ready",
  "dispatched",
];

const COMPLETED_ORDER_STATUSES: OrderStatus[] = [
  "delivered",
  "collected",
  "completed",
];

const CANCELLED_ORDER_STATUSES: OrderStatus[] = ["cancelled", "refunded"];

// Statuses from which an admin can no longer cancel an order.
const NON_CANCELLABLE_STATUSES: OrderStatus[] = [
  ...COMPLETED_ORDER_STATUSES,
  ...CANCELLED_ORDER_STATUSES,
];

type OutletContext = {
  id: string;
  code: string;
  name: string;
};

function resolveAdminOutlet(authorization: AuthorizationContext): OutletContext {
  const outletId = resolveAdminOutletId(authorization);
  const outlet = authorization.accessibleOutlets.find(
    (candidate) => candidate.id === outletId,
  );

  if (!outlet) {
    throw new NotFoundError("Outlet not found for the current admin user.");
  }

  return { id: outlet.id, code: outlet.code, name: outlet.name };
}

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function displayReference(publicId: string): string {
  return `#${publicId.slice(-6).toUpperCase()}`;
}

function statusFilterWhere(
  filter: AdminOrderStatusFilter,
): Prisma.OrderWhereInput {
  switch (filter) {
    case "live":
      // Live = instant orders still in flight. Upcoming pre-orders live under
      // the dedicated "scheduled" tab so the two tabs don't double-count.
      return { status: { in: LIVE_ORDER_STATUSES }, scheduledFor: null };
    case "scheduled":
      return {
        scheduledFor: { not: null },
        status: { notIn: NON_CANCELLABLE_STATUSES },
      };
    case "completed":
      return { status: { in: COMPLETED_ORDER_STATUSES } };
    case "cancelled":
      return { status: { in: CANCELLED_ORDER_STATUSES } };
    case "all":
    default:
      return {};
  }
}

function searchWhere(search: string | undefined): Prisma.OrderWhereInput {
  if (!search) return {};

  return {
    OR: [
      { publicId: { contains: search, mode: Prisma.QueryMode.insensitive } },
      { customerName: { contains: search, mode: Prisma.QueryMode.insensitive } },
      {
        customerPhone: { contains: search, mode: Prisma.QueryMode.insensitive },
      },
    ],
  };
}

const listItemInclude = {
  _count: { select: { items: true } },
  items: { select: { brandName: true } },
} satisfies Prisma.OrderInclude;

type AdminOrderListRow = Prisma.OrderGetPayload<{
  include: typeof listItemInclude;
}>;

function isPreOrderRow(row: {
  scheduledFor: Date | null;
}): boolean {
  return Boolean(row.scheduledFor);
}

function toListItemDto(row: AdminOrderListRow): AdminOrderListItemDto {
  const brandNames = Array.from(
    new Set(row.items.map((item) => item.brandName)),
  );

  return {
    id: row.id,
    publicId: row.publicId,
    displayReference: displayReference(row.publicId),
    status: row.status,
    fulfillmentType: row.fulfillmentType,
    timing: isPreOrderRow(row) ? "pre-order" : "instant",
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    itemCount: row._count.items,
    brandNames,
    currencyCode: row.currencyCode,
    totalMinor: row.totalMinor,
    paidMinor: row.paidMinor,
    balanceDueMinor: row.balanceDueMinor,
    placedAt: row.placedAt.toISOString(),
    scheduledFor: toIso(row.scheduledFor),
  };
}

export async function listAdminOrders(
  authorization: AuthorizationContext,
  market: Market,
  query: AdminOrderListQuery,
): Promise<AdminOrderListDto> {
  const outlet = resolveAdminOutlet(authorization);
  const base: Prisma.OrderWhereInput = {
    market,
    outletId: outlet.id,
  };
  const where: Prisma.OrderWhereInput = {
    ...base,
    ...statusFilterWhere(query.status),
    ...searchWhere(query.search),
  };

  const [total, rows, all, live, scheduled, completed, cancelled] =
    await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: listItemInclude,
        orderBy: [{ placedAt: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.order.count({ where: base }),
      prisma.order.count({ where: { ...base, ...statusFilterWhere("live") } }),
      prisma.order.count({
        where: { ...base, ...statusFilterWhere("scheduled") },
      }),
      prisma.order.count({
        where: { ...base, ...statusFilterWhere("completed") },
      }),
      prisma.order.count({
        where: { ...base, ...statusFilterWhere("cancelled") },
      }),
    ]);

  return {
    currencyCode: marketDefaults[market].currency,
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    counts: { all, live, scheduled, completed, cancelled },
    orders: rows.map(toListItemDto),
  };
}

const detailInclude = {
  outlet: { select: { id: true, code: true, name: true } },
  items: {
    orderBy: { sortOrder: "asc" as const },
    include: { kitchen: { select: { id: true, name: true } } },
  },
  adjustments: { orderBy: { createdAt: "asc" as const } },
  payments: {
    orderBy: { createdAt: "asc" as const },
    include: { refunds: { orderBy: { createdAt: "asc" as const } } },
  },
  statusLogs: { orderBy: { createdAt: "asc" as const } },
  amendments: { orderBy: { createdAt: "asc" as const } },
  deliveryAssignment: true,
  preOrder: true,
} satisfies Prisma.OrderInclude;

type AdminOrderDetailRow = Prisma.OrderGetPayload<{
  include: typeof detailInclude;
}>;

function toDetailDto(row: AdminOrderDetailRow): AdminOrderDetailDto {
  const assignment = row.deliveryAssignment;

  return {
    id: row.id,
    publicId: row.publicId,
    displayReference: displayReference(row.publicId),
    status: row.status,
    fulfillmentType: row.fulfillmentType,
    timing: isPreOrderRow(row) ? "pre-order" : "instant",
    source: row.source,
    currencyCode: row.currencyCode,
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
            recipient: row.deliveryRecipient,
            phone: row.deliveryPhone,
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
    items: row.items.map((item) => ({
      id: item.id,
      menuItemId: item.menuItemId,
      itemName: item.itemName,
      brandId: item.brandId,
      brandName: item.brandName,
      kitchenId: item.kitchenId,
      kitchenName: item.kitchen?.name ?? null,
      categoryName: item.categoryName,
      quantity: item.quantity,
      unitPriceMinor: item.unitPriceMinor,
      lineTotalMinor: item.lineTotalMinor,
      note: item.note,
      status: item.status,
    })),
    payments: row.payments.map((payment) => ({
      id: payment.id,
      type: payment.type,
      status: payment.status,
      gateway: payment.gateway,
      amountMinor: payment.amountMinor,
      currencyCode: payment.currencyCode,
      paidAt: toIso(payment.paidAt),
      createdAt: payment.createdAt.toISOString(),
    })),
    refunds: toOrderRefundSummary(row),
    adjustments: row.adjustments.map((adjustment) => ({
      kind: adjustment.kind,
      code: adjustment.code,
      name: adjustment.name,
      amountMinor: adjustment.amountMinor,
      rateBps: adjustment.rateBps,
    })),
    timeline: row.statusLogs.map((log) => ({
      id: log.id,
      status: log.status,
      note: log.note,
      createdAt: log.createdAt.toISOString(),
    })),
    amendments: row.amendments.map((amendment) => ({
      id: amendment.id,
      reason: amendment.reason,
      previousTotalMinor: amendment.previousTotalMinor,
      newTotalMinor: amendment.newTotalMinor,
      paymentAdjustmentMinor: amendment.paymentAdjustmentMinor,
      createdAt: amendment.createdAt.toISOString(),
    })),
    deliveryAssignment: assignment
      ? {
          id: assignment.id,
          partnerUserId: assignment.partnerUserId,
          status: assignment.status,
          notes: assignment.notes,
          assignedAt: toIso(assignment.assignedAt),
          acceptedAt: toIso(assignment.acceptedAt),
          pickedUpAt: toIso(assignment.pickedUpAt),
          deliveredAt: toIso(assignment.deliveredAt),
          failedAt: toIso(assignment.failedAt),
        }
      : null,
    preOrder: row.preOrder
      ? {
          id: row.preOrder.id,
          mode: row.preOrder.mode,
          fulfillmentDate: row.preOrder.fulfillmentDate.toISOString(),
          advanceDueMinor: row.preOrder.advanceDueMinor,
          amendmentCutoffAt: toIso(row.preOrder.amendmentCutoffAt),
          cancelledAt: toIso(row.preOrder.cancelledAt),
        }
      : null,
    placedAt: row.placedAt.toISOString(),
    scheduledFor: toIso(row.scheduledFor),
    confirmedAt: toIso(row.confirmedAt),
    readyAt: toIso(row.readyAt),
    completedAt: toIso(row.completedAt),
    cancelledAt: toIso(row.cancelledAt),
  };
}

async function requireAdminOrder(
  outletId: string,
  market: Market,
  orderId: string,
): Promise<AdminOrderDetailRow> {
  const order = await prisma.order.findFirst({
    where: { id: orderId, market, outletId },
    include: detailInclude,
  });

  if (!order) {
    throw new NotFoundError("Order not found for this outlet.");
  }

  return order;
}

export async function getAdminOrderDetail(
  authorization: AuthorizationContext,
  market: Market,
  orderId: string,
): Promise<AdminOrderDetailDto> {
  const outlet = resolveAdminOutlet(authorization);
  const order = await requireAdminOrder(outlet.id, market, orderId);
  return toDetailDto(order);
}

export async function getAdminOrderRefundPreview(
  authorization: AuthorizationContext,
  market: Market,
  orderId: string,
): Promise<OrderRefundPreviewDto> {
  const outlet = resolveAdminOutlet(authorization);
  return getOrderRefundPreview({ market, orderId, outletId: outlet.id });
}

export async function cancelAdminOrder(input: {
  authorization: AuthorizationContext;
  market: Market;
  orderId: string;
  body: AdminOrderCancelRequest;
  requestId?: string;
}): Promise<AdminOrderDetailDto> {
  const outlet = resolveAdminOutlet(input.authorization);
  const now = new Date();

  const order = await prisma.order.findFirst({
    where: { id: input.orderId, market: input.market, outletId: outlet.id },
    include: {
      preOrder: true,
      payments: { include: { refunds: true } },
    },
  });

  if (!order) {
    throw new NotFoundError("Order not found for this outlet.");
  }

  if (NON_CANCELLABLE_STATUSES.includes(order.status)) {
    throw new ConflictError(
      `An order in the ${order.status} state can no longer be cancelled.`,
    );
  }

  // FR-103 / FR-35: queue pending refunds for every completed gateway payment.
  // The refund pipeline (payment module) processes them downstream — we never
  // touch the gateway synchronously inside the cancel transaction.
  const refundablePayments = getRefundablePaymentRequests(order.payments);
  const refundEligibleMinor = refundablePayments.reduce(
    (total, entry) => total + entry.amountMinor,
    0,
  );

  const actorUserId = input.authorization.user.id;
  const note = input.body.notes
    ? `${input.body.reason} — ${input.body.notes}`
    : input.body.reason;

  await prisma.$transaction(async (tx) => {
    const cancelled = await tx.order.updateMany({
      where: { id: order.id, status: { notIn: NON_CANCELLABLE_STATUSES } },
      data: {
        status: "cancelled",
        cancelledAt: now,
      },
    });

    if (cancelled.count !== 1) {
      throw new ConflictError("Order has already been cancelled or completed.");
    }

    await tx.orderStatusLog.create({
      data: {
        orderId: order.id,
        actorUserId,
        status: "cancelled",
        note,
        metadata: {
          source: "admin_orders",
          action: "cancel",
          previousStatus: order.status,
          cancellationReason: input.body.reason,
          refundEligibleMinor,
        },
      },
    });

    if (order.preOrder && !order.preOrder.cancelledAt) {
      await tx.preOrder.update({
        where: { orderId: order.id },
        data: { cancelledAt: now },
      });
    }

    await createOrderRefundRequests({
      tx,
      orderId: order.id,
      payments: order.payments,
      actorUserId,
      reason: input.body.reason,
      source: "admin_orders",
    });

    await tx.auditLog.create({
      data: {
        actorUserId,
        actorType: "user",
        outletId: outlet.id,
        market: input.market,
        module: "orders",
        action: "CANCEL_ORDER",
        entityType: "Order",
        entityId: order.id,
        requestId: input.requestId ?? null,
        payload: {
          publicId: order.publicId,
          previousStatus: order.status,
          reason: input.body.reason,
          refundEligibleMinor,
        },
      },
    });
  });

  const refreshed = await requireAdminOrder(
    outlet.id,
    input.market,
    input.orderId,
  );

  void notifyOrderStatusChanged({
    market: input.market,
    orderId: order.id,
    previousStatus: order.status,
    nextStatus: "cancelled",
    cancellationReason: input.body.reason,
    refundEligibleMinor,
  });

  return toDetailDto(refreshed);
}

export async function assignAdminOrderDelivery(input: {
  authorization: AuthorizationContext;
  market: Market;
  orderId: string;
  body: AdminOrderAssignDeliveryRequest;
  requestId?: string;
}): Promise<AdminOrderDetailDto> {
  const outlet = resolveAdminOutlet(input.authorization);
  // Guarantee the order belongs to the caller's outlet before delegating.
  await requireAdminOrder(outlet.id, input.market, input.orderId);

  // FR-104: reuse the existing delivery assignment lifecycle (KDS service).
  await setKdsDeliveryAssignment({
    market: input.market,
    outletCode: outlet.code,
    orderId: input.orderId,
    body: {
      partnerUserId: input.body.partnerUserId,
      status: "assigned",
      notes: input.body.notes ?? undefined,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorUserId: input.authorization.user.id,
      actorType: "user",
      outletId: outlet.id,
      market: input.market,
      module: "orders",
      action: "ASSIGN_DELIVERY",
      entityType: "Order",
      entityId: input.orderId,
      requestId: input.requestId ?? null,
      payload: { partnerUserId: input.body.partnerUserId },
    },
  });

  const refreshed = await requireAdminOrder(
    outlet.id,
    input.market,
    input.orderId,
  );
  return toDetailDto(refreshed);
}

export async function listAdminOrderDeliveryPartners(
  authorization: AuthorizationContext,
  market: Market,
): Promise<AdminOrderDeliveryPartnerDto[]> {
  const outlet = resolveAdminOutlet(authorization);
  return listDeliveryStaffAvailability({ market, outletCode: outlet.code });
}

function csvCell(value: string | number | null | undefined): string {
  const text = value == null ? "" : String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export async function exportAdminOrdersCsv(
  authorization: AuthorizationContext,
  market: Market,
  query: { status: AdminOrderStatusFilter; search?: string },
): Promise<string> {
  const outlet = resolveAdminOutlet(authorization);
  const rows = await prisma.order.findMany({
    where: {
      market,
      outletId: outlet.id,
      ...statusFilterWhere(query.status),
      ...searchWhere(query.search),
    },
    include: listItemInclude,
    orderBy: [{ placedAt: "desc" }],
    take: 5000,
  });

  const header = [
    "Reference",
    "Public ID",
    "Status",
    "Timing",
    "Fulfilment",
    "Customer",
    "Phone",
    "Items",
    "Brands",
    "Currency",
    "Total (minor)",
    "Paid (minor)",
    "Balance Due (minor)",
    "Placed At",
    "Scheduled For",
  ];

  const lines = rows.map((row) => {
    const dto = toListItemDto(row);
    return [
      dto.displayReference,
      dto.publicId,
      dto.status,
      dto.timing,
      dto.fulfillmentType,
      dto.customerName,
      dto.customerPhone,
      dto.itemCount,
      dto.brandNames.join(" | "),
      dto.currencyCode,
      dto.totalMinor,
      dto.paidMinor,
      dto.balanceDueMinor,
      dto.placedAt,
      dto.scheduledFor,
    ]
      .map(csvCell)
      .join(",");
  });

  return [header.map(csvCell).join(","), ...lines].join("\n");
}
