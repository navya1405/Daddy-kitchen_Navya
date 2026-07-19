import {
  Prisma,
  prisma,
  type DeliveryStatus,
  type Market,
  type OrderItemStatus,
  type OrderStatus,
} from "@repo/db";
import type {
  KdsCollectBalanceRequest,
  KdsDeliveryAssignmentRequest,
  KdsDeliveryStatusRequest,
  KdsOrderAcceptRequest,
  KdsOrderCancelRequest,
  KdsOrderCardDto,
  KdsOrderDetailDto,
  KdsOrderItemDto,
  KdsOrderItemStatusRequest,
  KdsOrderListDto,
  KdsOrderStatusRequest,
  KdsPreorderPlanningDto,
  KdsPreorderState,
  KdsStation,
  KdsView,
} from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import {
  notifyDeliveryDriverAssigned,
  notifyDeliveryStatusChanged,
  notifyOrderStatusChanged,
} from "@/modules/notifications/notification-events.js";
import { createOrderRefundRequests } from "@/modules/payment/refunds.service.js";

import type { KdsListQuery } from "./kds.schemas.js";

const preOrderDueWindowMinutes = 30;
const preOrderDueWindowMs = preOrderDueWindowMinutes * 60 * 1000;

const kdsOrderInclude = {
  outlet: { select: { id: true, code: true, name: true } },
  items: {
    orderBy: { sortOrder: "asc" as const },
    include: { kitchen: { select: { id: true, name: true } } },
  },
  payments: {
    orderBy: { createdAt: "asc" as const },
    include: { refunds: true },
  },
  preOrder: true,
  deliveryAssignment: true,
} satisfies Prisma.OrderInclude;

const kdsOrderDetailInclude = {
  ...kdsOrderInclude,
  statusLogs: { orderBy: { createdAt: "asc" as const } },
} satisfies Prisma.OrderInclude;

type KdsOrderRow = Prisma.OrderGetPayload<{ include: typeof kdsOrderInclude }>;
type KdsOrderDetailRow = Prisma.OrderGetPayload<{
  include: typeof kdsOrderDetailInclude;
}>;
type KdsOutletRow = KdsOrderRow["outlet"];

type KdsListInput = {
  market: Market;
  outletCode: string;
  station: KdsStation;
  view: KdsView;
  query: KdsListQuery;
};

const allowedOrderTransitions: Partial<Record<OrderStatus, OrderStatus[]>> = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["collected", "dispatched"],
  dispatched: ["delivered", "completed"],
  delivered: ["completed"],
  collected: ["completed"],
};

const allowedItemTransitions: Partial<
  Record<OrderItemStatus, OrderItemStatus[]>
> = {
  pending: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
};

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function isCompletedOrderStatus(status: OrderStatus): boolean {
  return ["collected", "delivered", "completed"].includes(status);
}

function isPreOrder(
  row: Pick<KdsOrderRow, "scheduledFor" | "preOrder">,
): boolean {
  return Boolean(row.scheduledFor ?? row.preOrder);
}

function readScheduledFor(
  row: Pick<KdsOrderRow, "scheduledFor" | "preOrder">,
): Date | null {
  return row.scheduledFor ?? row.preOrder?.fulfillmentDate ?? null;
}

function isDueSoon(row: KdsOrderRow, now: Date): boolean {
  const scheduledFor = readScheduledFor(row);

  return Boolean(
    scheduledFor &&
    scheduledFor.getTime() <= now.getTime() + preOrderDueWindowMs &&
    ["placed", "confirmed"].includes(row.status),
  );
}

function toPreorderState(row: KdsOrderRow, now: Date): KdsPreorderState | null {
  if (!isPreOrder(row)) return null;
  if (row.status === "cancelled" || row.preOrder?.cancelledAt)
    return "cancelled";
  if (isCompletedOrderStatus(row.status)) return "completed";
  if (row.status === "ready") return "ready";
  if (row.status === "preparing") return "active";
  if (isDueSoon(row, now)) return "due_soon";

  return "scheduled";
}

function channelLabel(fulfillmentType: KdsOrderRow["fulfillmentType"]): string {
  if (fulfillmentType === "delivery") return "Delivery";
  if (fulfillmentType === "pickup") return "Pickup";
  return "Walk-in";
}

function displayReference(publicId: string): string {
  return `#${publicId.slice(-6).toUpperCase()}`;
}

function toOrderItemDto(item: KdsOrderRow["items"][number]): KdsOrderItemDto {
  return {
    id: item.id,
    menuItemId: item.menuItemId,
    quantity: item.quantity,
    name: item.itemName,
    note: item.note,
    category: {
      id: item.categoryId,
      name: item.categoryName,
    },
    kitchen: item.kitchen
      ? {
          id: item.kitchen.id,
          name: item.kitchen.name,
        }
      : null,
    status: item.status,
    preparedAt: toIso(item.preparedAt),
    readyAt: toIso(item.readyAt),
    dispatchedAt: toIso(item.dispatchedAt),
  };
}

function toOrderCardDto(row: KdsOrderRow, now: Date): KdsOrderCardDto {
  const scheduledFor = readScheduledFor(row);

  return {
    id: row.id,
    publicId: row.publicId,
    displayReference: displayReference(row.publicId),
    status: row.status,
    timing: isPreOrder(row) ? "pre-order" : "instant",
    preorderState: toPreorderState(row, now),
    fulfillmentType: row.fulfillmentType as "delivery" | "pickup",
    channelLabel: channelLabel(row.fulfillmentType),
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    scheduledFor: toIso(scheduledFor),
    placedAt: row.placedAt.toISOString(),
    confirmedAt: toIso(row.confirmedAt),
    prepEtaMinutes: row.prepEtaMinutes,
    readyAt: toIso(row.readyAt),
    completedAt: toIso(row.completedAt),
    paidMinor: row.paidMinor,
    balanceDueMinor: row.balanceDueMinor,
    totalMinor: row.totalMinor,
    currencyCode: row.currencyCode,
    payment: {
      paidMinor: row.paidMinor,
      balanceDueMinor: row.balanceDueMinor,
      totalMinor: row.totalMinor,
      paidInFull: row.balanceDueMinor === 0,
    },
    items: row.items.map(toOrderItemDto),
    deliveryAssignment: row.deliveryAssignment
      ? {
          id: row.deliveryAssignment.id,
          partnerUserId: row.deliveryAssignment.partnerUserId,
          status: row.deliveryAssignment.status,
          notes: row.deliveryAssignment.notes,
          assignedAt: toIso(row.deliveryAssignment.assignedAt),
          acceptedAt: toIso(row.deliveryAssignment.acceptedAt),
          pickedUpAt: toIso(row.deliveryAssignment.pickedUpAt),
          estimatedDeliveryMinutes:
            row.deliveryAssignment.estimatedDeliveryMinutes,
          deliveredAt: toIso(row.deliveryAssignment.deliveredAt),
          failedAt: toIso(row.deliveryAssignment.failedAt),
        }
      : null,
  };
}

function toOrderDetailDto(
  row: KdsOrderDetailRow,
  now = new Date(),
): KdsOrderDetailDto {
  return {
    ...toOrderCardDto(row, now),
    outlet: row.outlet,
    customer: {
      name: row.customerName,
      email: row.customerEmail,
      phone: row.customerPhone,
      note: row.customerNote,
    },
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
    statusLogs: row.statusLogs.map((log) => ({
      id: log.id,
      status: log.status,
      note: log.note,
      metadata: log.metadata,
      createdAt: log.createdAt.toISOString(),
    })),
    deliveryAssignment: toOrderCardDto(row, now).deliveryAssignment ?? null,
    preOrder: row.preOrder
      ? {
          id: row.preOrder.id,
          mode: row.preOrder.mode,
          fulfillmentDate: row.preOrder.fulfillmentDate.toISOString(),
          advanceDueMinor: row.preOrder.advanceDueMinor,
          amendmentCutoffAt: toIso(row.preOrder.amendmentCutoffAt),
          reconfirmedAt: toIso(row.preOrder.reconfirmedAt),
          cancelledAt: toIso(row.preOrder.cancelledAt),
        }
      : null,
  };
}

async function resolveOutlet(
  market: Market,
  outletCode: string,
): Promise<KdsOutletRow> {
  const outlet = await prisma.outlet.findFirst({
    where: { market, code: outletCode },
    select: { id: true, code: true, name: true },
  });

  if (!outlet) {
    throw new NotFoundError("Outlet not found.");
  }

  return outlet;
}

function statusFilterForView(
  station: KdsStation,
  view: KdsView,
): OrderStatus[] {
  if (station === "kitchen") {
    if (view === "incoming") return ["placed"];
    if (view === "queue") return ["confirmed"];
    if (view === "active") return ["preparing"];
    if (view === "preorders")
      return [
        "placed",
        "confirmed",
        "preparing",
        "ready",
        "cancelled",
        "collected",
        "dispatched",
        "delivered",
        "completed",
      ];
    if (view === "ready" || view === "completed") return ["ready"];
  }

  if (station === "counter") {
    if (view === "ready") return ["ready"];
    if (view === "preorders")
      return [
        "placed",
        "confirmed",
        "preparing",
        "ready",
        "cancelled",
        "collected",
        "completed",
      ];
    if (view === "in-progress") return ["placed", "confirmed", "preparing"];
    if (view === "history") return ["collected", "completed", "cancelled"];
  }

  throw new ValidationError(`View '${view}' is not valid for ${station}.`, [
    { path: "view", message: `Unsupported ${station} view.` },
  ]);
}

function baseWhere(
  input: KdsListInput,
  outlet: KdsOutletRow,
): Prisma.OrderWhereInput {
  const where: Prisma.OrderWhereInput = {
    market: input.market,
    outletId: outlet.id,
    status: { in: statusFilterForView(input.station, input.view) },
  };

  if (input.query.search) {
    where.OR = [
      {
        publicId: {
          contains: input.query.search,
          mode: Prisma.QueryMode.insensitive,
        },
      },
      {
        customerName: {
          contains: input.query.search,
          mode: Prisma.QueryMode.insensitive,
        },
      },
      {
        customerPhone: {
          contains: input.query.search,
          mode: Prisma.QueryMode.insensitive,
        },
      },
    ];
  }

  if (input.query.categoryIds?.length) {
    where.items = { some: { categoryId: { in: input.query.categoryIds } } };
  }

  if (input.station === "counter") {
    // Counter station only handles pickup/pre-order pickup handover.
    // Caller-provided fulfillmentType filter is ignored here on purpose.
    where.fulfillmentType = "pickup";
  } else if (input.query.fulfillmentType?.length) {
    where.fulfillmentType = { in: input.query.fulfillmentType };
  }

  return where;
}

function matchesTimingFilter(row: KdsOrderRow, query: KdsListQuery): boolean {
  if (!query.timing?.length) return true;
  const timing = isPreOrder(row) ? "pre-order" : "instant";
  return query.timing.includes(timing);
}

function matchesViewSemantics(
  row: KdsOrderRow,
  station: KdsStation,
  view: KdsView,
  now: Date,
): boolean {
  const preOrder = isPreOrder(row);

  if (station === "counter" && row.fulfillmentType !== "pickup") {
    return false;
  }

  if (station === "kitchen" && view === "incoming") {
    return !preOrder || isDueSoon(row, now);
  }

  if (station === "kitchen" && view === "queue") {
    return !preOrder || isDueSoon(row, now);
  }

  if (view === "preorders") {
    return preOrder;
  }

  return true;
}

function summarizeOrders(
  orders: KdsOrderCardDto[],
): KdsOrderListDto["summary"] {
  return {
    total: orders.length,
    incoming: orders.filter((order) => order.status === "placed").length,
    queue: orders.filter((order) => order.status === "confirmed").length,
    active: orders.filter((order) => order.status === "preparing").length,
    ready: orders.filter((order) => order.status === "ready").length,
    preordersToday: orders.filter((order) => order.timing === "pre-order")
      .length,
    balanceDueMinor: orders.reduce(
      (total, order) => total + order.balanceDueMinor,
      0,
    ),
  };
}

function isPlanningPreorder(row: KdsOrderRow): boolean {
  return (
    isPreOrder(row) &&
    row.status !== "cancelled" &&
    !row.preOrder?.cancelledAt &&
    !isCompletedOrderStatus(row.status)
  );
}

function summarizePreorderPlanning(
  rows: KdsOrderRow[],
): KdsPreorderPlanningDto {
  const planningRows = rows.filter(isPlanningPreorder);
  const brandMap = new Map<
    string,
    {
      brandId: string;
      brandName: string;
      orderIds: Set<string>;
      itemQuantity: number;
    }
  >();
  const productMap = new Map<
    string,
    {
      menuItemId: string | null;
      name: string;
      brandName: string;
      quantity: number;
    }
  >();
  const scheduleMap = new Map<
    string,
    { scheduledFor: string | null; orderCount: number; itemQuantity: number }
  >();

  for (const row of planningRows) {
    const scheduledFor = toIso(readScheduledFor(row));
    const scheduleKey = scheduledFor ?? "unscheduled";
    const schedule = scheduleMap.get(scheduleKey) ?? {
      scheduledFor,
      orderCount: 0,
      itemQuantity: 0,
    };
    schedule.orderCount += 1;

    for (const item of row.items) {
      schedule.itemQuantity += item.quantity;

      const brand = brandMap.get(item.brandId) ?? {
        brandId: item.brandId,
        brandName: item.brandName,
        orderIds: new Set<string>(),
        itemQuantity: 0,
      };
      brand.orderIds.add(row.id);
      brand.itemQuantity += item.quantity;
      brandMap.set(item.brandId, brand);

      const productKey = item.menuItemId ?? `${item.brandId}:${item.itemName}`;
      const product = productMap.get(productKey) ?? {
        menuItemId: item.menuItemId,
        name: item.itemName,
        brandName: item.brandName,
        quantity: 0,
      };
      product.quantity += item.quantity;
      productMap.set(productKey, product);
    }

    scheduleMap.set(scheduleKey, schedule);
  }

  return {
    totalPreorderCount: planningRows.length,
    totalItemQuantity: Array.from(productMap.values()).reduce(
      (total, product) => total + product.quantity,
      0,
    ),
    brandBreakdown: Array.from(brandMap.values())
      .map((brand) => ({
        brandId: brand.brandId,
        brandName: brand.brandName,
        orderCount: brand.orderIds.size,
        itemQuantity: brand.itemQuantity,
      }))
      .sort(
        (a, b) =>
          b.itemQuantity - a.itemQuantity ||
          a.brandName.localeCompare(b.brandName),
      ),
    productQuantities: Array.from(productMap.values()).sort(
      (a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name),
    ),
    fulfillmentSchedule: Array.from(scheduleMap.values()).sort((a, b) => {
      if (!a.scheduledFor) return 1;
      if (!b.scheduledFor) return -1;
      return a.scheduledFor.localeCompare(b.scheduledFor);
    }),
  };
}

function assertTransition(
  previous: OrderStatus,
  next: OrderStatus,
  fulfillmentType: KdsOrderRow["fulfillmentType"],
) {
  if (!allowedOrderTransitions[previous]?.includes(next)) {
    throw new ConflictError(`Cannot move order from ${previous} to ${next}.`);
  }

  if (next === "collected" && fulfillmentType !== "pickup") {
    throw new ConflictError("Only pickup orders can be collected at counter.");
  }

  if (next === "dispatched" && fulfillmentType !== "delivery") {
    throw new ConflictError("Only delivery orders can be dispatched.");
  }
}

function timestampUpdateForStatus(
  status: OrderStatus,
  now: Date,
): Prisma.OrderUpdateInput {
  if (status === "confirmed") return { confirmedAt: now };
  if (status === "ready") return { readyAt: now };
  if (status === "completed") return { completedAt: now };
  if (status === "cancelled") return { cancelledAt: now };

  return {};
}

function statusLogMetadata(input: {
  action: string;
  station?: KdsStation;
  previousStatus: OrderStatus;
}): Prisma.InputJsonObject {
  return {
    source: "kds",
    action: input.action,
    station: input.station ?? null,
    previousStatus: input.previousStatus,
  };
}

async function transitionOrder(input: {
  market: Market;
  outletCode: string;
  orderId: string;
  status: OrderStatus;
  note?: string | null;
  station?: KdsStation;
  action: string;
  prepEtaMinutes?: number;
}): Promise<KdsOrderDetailDto> {
  const outlet = await resolveOutlet(input.market, input.outletCode);

  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: input.orderId, market: input.market, outletId: outlet.id },
      include: {
        ...kdsOrderInclude,
        payments: {
          orderBy: { createdAt: "asc" as const },
          include: { refunds: true },
        },
      },
    });

    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    assertTransition(order.status, input.status, order.fulfillmentType);

    const updated = await tx.order.update({
      where: { id: order.id },
      data: {
        status: input.status,
        ...timestampUpdateForStatus(input.status, new Date()),
        ...(input.prepEtaMinutes !== undefined
          ? { prepEtaMinutes: input.prepEtaMinutes }
          : {}),
        statusLogs: {
          create: {
            actorUserId: null,
            status: input.status,
            note: input.note ?? null,
            metadata: statusLogMetadata({
              action: input.action,
              station: input.station,
              previousStatus: order.status,
            }),
          },
        },
      },
      include: kdsOrderDetailInclude,
    });

    return { updated, previousStatus: order.status };
  });

  void notifyOrderStatusChanged({
    market: input.market,
    orderId: result.updated.id,
    previousStatus: result.previousStatus,
    nextStatus: result.updated.status,
  });

  return toOrderDetailDto(result.updated);
}

export async function listKdsOrders(
  input: KdsListInput,
): Promise<KdsOrderListDto> {
  const now = new Date();
  const outlet = await resolveOutlet(input.market, input.outletCode);
  const rows = await prisma.order.findMany({
    where: baseWhere(input, outlet),
    include: kdsOrderInclude,
    orderBy: [{ scheduledFor: "asc" }, { placedAt: "asc" }],
    take: 200,
  });
  const orders = rows
    .filter((row) => matchesTimingFilter(row, input.query))
    .filter((row) => matchesViewSemantics(row, input.station, input.view, now))
    .map((row) => toOrderCardDto(row, now));

  return {
    outlet,
    station: input.station,
    view: input.view,
    generatedAt: now.toISOString(),
    summary: summarizeOrders(orders),
    preorderPlanning:
      input.view === "preorders" ? summarizePreorderPlanning(rows) : undefined,
    orders,
  };
}

export async function getKdsOrderDetail(input: {
  market: Market;
  outletCode: string;
  orderId: string;
}): Promise<KdsOrderDetailDto> {
  const outlet = await resolveOutlet(input.market, input.outletCode);
  const order = await prisma.order.findFirst({
    where: { id: input.orderId, market: input.market, outletId: outlet.id },
    include: kdsOrderDetailInclude,
  });

  if (!order) {
    throw new NotFoundError("Order not found.");
  }

  return toOrderDetailDto(order);
}

export async function acceptKdsOrder(input: {
  market: Market;
  outletCode: string;
  orderId: string;
  body: KdsOrderAcceptRequest;
}): Promise<KdsOrderDetailDto> {
  return transitionOrder({
    market: input.market,
    outletCode: input.outletCode,
    orderId: input.orderId,
    status: "confirmed",
    note: input.body.note ?? "Order accepted.",
    station: input.body.station ?? "kitchen",
    action: "accept",
    prepEtaMinutes: input.body.prepEtaMinutes,
  });
}

export async function cancelKdsOrder(input: {
  market: Market;
  outletCode: string;
  orderId: string;
  body: KdsOrderCancelRequest;
}): Promise<KdsOrderDetailDto> {
  const outlet = await resolveOutlet(input.market, input.outletCode);
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: input.orderId, market: input.market, outletId: outlet.id },
      include: kdsOrderInclude,
    });

    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    assertTransition(order.status, "cancelled", order.fulfillmentType);

    const now = new Date();
    const cancelled = await tx.order.updateMany({
      where: {
        id: order.id,
        status: order.status,
      },
      data: {
        status: "cancelled",
        cancelledAt: now,
      },
    });

    if (cancelled.count !== 1) {
      throw new ConflictError("Order has already moved out of a cancellable state.");
    }

    await tx.orderStatusLog.create({
      data: {
        orderId: order.id,
        actorUserId: null,
        status: "cancelled",
        note: input.body.reason,
        metadata: statusLogMetadata({
          action: "cancel",
          station: input.body.station,
          previousStatus: order.status,
        }),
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
      actorUserId: null,
      reason: input.body.reason,
      source: "kds",
    });

    const updated = await tx.order.findFirst({
      where: { id: order.id },
      include: kdsOrderDetailInclude,
    });

    if (!updated) {
      throw new NotFoundError("Order not found.");
    }

    return { updated, previousStatus: order.status };
  });

  void notifyOrderStatusChanged({
    market: input.market,
    orderId: result.updated.id,
    previousStatus: result.previousStatus,
    nextStatus: result.updated.status,
  });

  return toOrderDetailDto(result.updated);
}

export async function updateKdsOrderStatus(input: {
  market: Market;
  outletCode: string;
  orderId: string;
  body: KdsOrderStatusRequest;
}): Promise<KdsOrderDetailDto> {
  return transitionOrder({
    market: input.market,
    outletCode: input.outletCode,
    orderId: input.orderId,
    status: input.body.status,
    note: input.body.note ?? null,
    station: input.body.station,
    action: "status",
  });
}

export async function updateKdsOrderItemStatus(input: {
  market: Market;
  outletCode: string;
  orderId: string;
  itemId: string;
  body: KdsOrderItemStatusRequest;
}): Promise<KdsOrderDetailDto> {
  const outlet = await resolveOutlet(input.market, input.outletCode);

  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: input.orderId, market: input.market, outletId: outlet.id },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    const item = order.items.find((candidate) => candidate.id === input.itemId);

    if (!item) {
      throw new NotFoundError("Order item not found.");
    }

    if (!allowedItemTransitions[item.status]?.includes(input.body.status)) {
      throw new ConflictError(
        `Cannot move item from ${item.status} to ${input.body.status}.`,
      );
    }

    const now = new Date();
    await tx.orderItem.update({
      where: { id: item.id },
      data: {
        status: input.body.status,
        preparedAt: input.body.status === "preparing" ? now : undefined,
        readyAt: input.body.status === "ready" ? now : undefined,
      },
    });

    return tx.order.findFirst({
      where: { id: input.orderId, market: input.market, outletId: outlet.id },
      include: kdsOrderDetailInclude,
    });
  });

  if (!updated) {
    throw new NotFoundError("Order not found.");
  }

  return toOrderDetailDto(updated);
}

export async function collectKdsOrderBalance(input: {
  market: Market;
  outletCode: string;
  orderId: string;
  body: KdsCollectBalanceRequest;
}): Promise<KdsOrderDetailDto> {
  const outlet = await resolveOutlet(input.market, input.outletCode);

  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: input.orderId, market: input.market, outletId: outlet.id },
      include: kdsOrderInclude,
    });

    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    if (order.status === "cancelled" || order.status === "refunded") {
      throw new ConflictError("Cannot collect balance on a cancelled order.");
    }

    if (order.balanceDueMinor <= 0) {
      throw new ConflictError("Order has no remaining balance.");
    }

    if (input.body.amountMinor > order.balanceDueMinor) {
      throw new ValidationError("Collected amount exceeds remaining balance.", [
        { path: "amountMinor", message: "Amount cannot exceed balance due." },
      ]);
    }

    const now = new Date();
    await tx.payment.create({
      data: {
        orderId: order.id,
        type: "remaining",
        status: "completed",
        gateway: input.body.method,
        amountMinor: input.body.amountMinor,
        currencyCode: order.currencyCode,
        gatewayReference: input.body.reference ?? null,
        paidAt: now,
        metadata: {
          source: "kds",
          action: "collect_balance",
          note: input.body.note ?? null,
        },
      },
    });

    return tx.order.update({
      where: { id: order.id },
      data: {
        paidMinor: { increment: input.body.amountMinor },
        balanceDueMinor: { decrement: input.body.amountMinor },
      },
      include: kdsOrderDetailInclude,
    });
  });

  return toOrderDetailDto(updated);
}

export async function handoverKdsOrder(input: {
  market: Market;
  outletCode: string;
  orderId: string;
  body: { note?: string };
}): Promise<KdsOrderDetailDto> {
  const outlet = await resolveOutlet(input.market, input.outletCode);
  const order = await prisma.order.findFirst({
    where: { id: input.orderId, market: input.market, outletId: outlet.id },
    include: kdsOrderInclude,
  });

  if (!order) {
    throw new NotFoundError("Order not found.");
  }

  if (order.fulfillmentType !== "pickup") {
    throw new ConflictError(
      "Only pickup orders can be handed over at counter.",
    );
  }

  if (order.balanceDueMinor > 0) {
    throw new ConflictError("Collect remaining balance before handover.");
  }

  return transitionOrder({
    market: input.market,
    outletCode: input.outletCode,
    orderId: input.orderId,
    status: "collected",
    note: input.body.note ?? "Order handed over.",
    station: "counter",
    action: "handover",
  });
}

function deliveryTimestampUpdate(
  status: DeliveryStatus,
  now: Date,
): {
  assignedAt?: Date;
  acceptedAt?: Date;
  pickedUpAt?: Date;
  deliveredAt?: Date;
  failedAt?: Date;
} {
  if (status === "assigned") return { assignedAt: now };
  if (status === "accepted") return { acceptedAt: now };
  if (status === "picked_up") return { pickedUpAt: now };
  if (status === "delivered") return { deliveredAt: now };
  if (status === "failed") return { failedAt: now };

  return {};
}

export async function setKdsDeliveryAssignment(input: {
  market: Market;
  outletCode: string;
  orderId: string;
  body: KdsDeliveryAssignmentRequest;
}): Promise<KdsOrderDetailDto> {
  const outlet = await resolveOutlet(input.market, input.outletCode);

  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: input.orderId, market: input.market, outletId: outlet.id },
      include: kdsOrderInclude,
    });

    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    if (order.fulfillmentType !== "delivery") {
      throw new ConflictError(
        "Only delivery orders can have delivery assignments.",
      );
    }

    const now = new Date();
    const status =
      input.body.status ?? (input.body.partnerUserId ? "assigned" : "pending");
    const assignment = await tx.deliveryAssignment.upsert({
      where: { orderId: order.id },
      create: {
        order: { connect: { id: order.id } },
        outlet: { connect: { id: outlet.id } },
        partnerUser: input.body.partnerUserId
          ? { connect: { id: input.body.partnerUserId } }
          : undefined,
        status,
        notes: input.body.notes ?? null,
        ...deliveryTimestampUpdate(status, now),
      },
      update: {
        partnerUser:
          input.body.partnerUserId === undefined
            ? undefined
            : input.body.partnerUserId
              ? { connect: { id: input.body.partnerUserId } }
              : { disconnect: true },
        status,
        notes: input.body.notes ?? undefined,
        ...deliveryTimestampUpdate(status, now),
      },
    });

    const updated = await tx.order.findFirst({
      where: { id: input.orderId, market: input.market, outletId: outlet.id },
      include: kdsOrderDetailInclude,
    });

    return {
      updated,
      assignmentStatus: assignment.status,
      partnerUserId: assignment.partnerUserId,
    };
  });

  if (!result.updated) {
    throw new NotFoundError("Order not found.");
  }

  void notifyDeliveryStatusChanged({
    market: input.market,
    orderId: result.updated.id,
    status: result.assignmentStatus,
  });

  if (result.assignmentStatus === "assigned" && result.partnerUserId) {
    void notifyDeliveryDriverAssigned({
      market: input.market,
      orderId: result.updated.id,
      partnerUserId: result.partnerUserId,
    });
  }

  return toOrderDetailDto(result.updated);
}

function orderStatusForDeliveryStatus(
  status: KdsDeliveryStatusRequest["status"],
): OrderStatus | null {
  if (status === "picked_up" || status === "en_route") return "dispatched";
  if (status === "delivered") return "delivered";
  if (status === "completed") return "completed";

  return null;
}

export async function updateKdsDeliveryStatus(input: {
  market: Market;
  outletCode: string;
  orderId: string;
  body: KdsDeliveryStatusRequest;
}): Promise<KdsOrderDetailDto> {
  const outlet = await resolveOutlet(input.market, input.outletCode);

  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: input.orderId, market: input.market, outletId: outlet.id },
      include: kdsOrderInclude,
    });

    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    if (order.fulfillmentType !== "delivery") {
      throw new ConflictError("Only delivery orders can use delivery status.");
    }

    const now = new Date();
    const assignmentStatus: DeliveryStatus =
      input.body.status === "completed" ? "delivered" : input.body.status;

    const assignment = await tx.deliveryAssignment.upsert({
      where: { orderId: order.id },
      create: {
        order: { connect: { id: order.id } },
        outlet: { connect: { id: outlet.id } },
        status: assignmentStatus,
        notes: null,
        ...deliveryTimestampUpdate(assignmentStatus, now),
      },
      update: {
        status: assignmentStatus,
        ...deliveryTimestampUpdate(assignmentStatus, now),
      },
    });

    const targetStatus = orderStatusForDeliveryStatus(input.body.status);

    if (targetStatus && targetStatus !== order.status) {
      assertTransition(order.status, targetStatus, order.fulfillmentType);

      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          status: targetStatus,
          ...timestampUpdateForStatus(targetStatus, now),
          statusLogs: {
            create: {
              actorUserId: null,
              status: targetStatus,
              note: input.body.note ?? null,
              metadata: statusLogMetadata({
                action: "delivery_status",
                station: undefined,
                previousStatus: order.status,
              }),
            },
          },
        },
        include: kdsOrderDetailInclude,
      });

      return { updated, assignmentStatus: assignment.status };
    }

    const updated = await tx.order.findFirst({
      where: { id: input.orderId, market: input.market, outletId: outlet.id },
      include: kdsOrderDetailInclude,
    });

    return { updated, assignmentStatus: assignment.status };
  });

  if (!result.updated) {
    throw new NotFoundError("Order not found.");
  }

  void notifyDeliveryStatusChanged({
    market: input.market,
    orderId: result.updated.id,
    status: result.assignmentStatus,
  });

  return toOrderDetailDto(result.updated);
}
