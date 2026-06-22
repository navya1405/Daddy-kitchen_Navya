import { Prisma, prisma, type DeliveryStatus, type Market } from "@repo/db";
import type {
  DeliveryAssignmentBucket,
  DeliveryHistoryQuery,
  DeliveryOrderCardDto,
  DeliveryOrderDetailDto,
  DeliveryProfileDto,
  DeliveryProfileOutlet,
  DeliveryProfileVehicle,
  DeliveryStaffAvailabilityDto,
  PublicOrderPaymentMethod,
} from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { updateKdsDeliveryStatus } from "@/modules/kds/kds.service.js";

const cardOrderInclude = {
  outlet: { select: { id: true, code: true, name: true } },
  items: {
    orderBy: { sortOrder: "asc" as const },
    select: {
      id: true,
      kitchen: { select: { id: true, name: true } },
    },
  },
  deliveryAssignment: true,
  payments: {
    orderBy: { createdAt: "asc" as const },
    take: 1,
    select: { gateway: true },
  },
} satisfies Prisma.OrderInclude;

const detailOrderInclude = {
  outlet: {
    select: {
      id: true,
      code: true,
      name: true,
      address: true,
      phone: true,
      latitude: true,
      longitude: true,
    },
  },
  items: {
    orderBy: { sortOrder: "asc" as const },
    include: { kitchen: { select: { id: true, name: true } } },
  },
  deliveryAssignment: true,
  payments: {
    orderBy: { createdAt: "asc" as const },
    take: 1,
    select: { gateway: true },
  },
} satisfies Prisma.OrderInclude;

type DeliveryCardOrderRow = Prisma.OrderGetPayload<{
  include: typeof cardOrderInclude;
}>;
type DeliveryDetailOrderRow = Prisma.OrderGetPayload<{
  include: typeof detailOrderInclude;
}>;

const bucketStatuses: Record<DeliveryAssignmentBucket, DeliveryStatus[]> = {
  assigned: ["pending", "assigned", "accepted"],
  active: ["picked_up", "en_route"],
  completed: ["delivered", "failed", "cancelled"],
};

const activeAssignmentStatuses: DeliveryStatus[] = [
  "pending",
  "assigned",
  "accepted",
  "picked_up",
  "en_route",
];

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function displayReference(publicId: string): string {
  return `#${publicId.slice(-6).toUpperCase()}`;
}

function shortenAddress(
  parts: Array<string | null | undefined>,
): string | null {
  const cleaned = parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part && part.length));
  if (cleaned.length === 0) return null;
  return cleaned.join(", ");
}

function decimalToNumber(
  value: Prisma.Decimal | null | undefined,
): number | null {
  if (value === null || value === undefined) return null;
  return Number(value.toString());
}

function staffCodeFor(profileId: string): string {
  const tail = profileId.replace(/-/g, "").slice(-4).toUpperCase();
  return `DL-${tail}`;
}

function customerNameShort(name: string): string {
  const trimmed = name.trim();
  const [first, second] = trimmed.split(/\s+/);
  if (!first) return trimmed;
  if (!second) return first;
  return `${first} ${second.charAt(0).toUpperCase()}.`;
}

function deliveryDurationSeconds(
  pickedUpAt: Date | null | undefined,
  deliveredAt: Date | null | undefined,
): number | null {
  if (!pickedUpAt || !deliveredAt) return null;
  return Math.max(
    0,
    Math.floor((deliveredAt.getTime() - pickedUpAt.getTime()) / 1000),
  );
}

function paymentMethodFor(
  row: { gateway: string } | null | undefined,
): PublicOrderPaymentMethod | null {
  if (row?.gateway === "cod") return "cod";
  if (row?.gateway === "pay_at_pickup") return "pay_at_pickup";
  if (row?.gateway === "online") return "online";
  return null;
}

function toCardDto(row: DeliveryCardOrderRow): DeliveryOrderCardDto {
  const assignment = row.deliveryAssignment;
  const firstKitchenName =
    row.items.find((item) => item.kitchen)?.kitchen?.name ?? null;

  return {
    id: row.id,
    publicId: row.publicId,
    displayReference: displayReference(row.publicId),
    status: row.status,
    assignmentStatus: assignment?.status ?? "pending",
    kitchenName: firstKitchenName,
    outletCode: row.outlet.code,
    pickupAddressShort: row.outlet.name,
    dropAddressShort: shortenAddress([
      row.addressLine1,
      row.addressLine2,
      row.city,
      row.postalCode,
    ]),
    customerNameShort: customerNameShort(row.customerName),
    paymentSummary: {
      paidMinor: row.paidMinor,
      balanceDueMinor: row.balanceDueMinor,
      totalMinor: row.totalMinor,
      paidInFull: row.balanceDueMinor === 0,
    },
    paymentMethod: paymentMethodFor(row.payments[0]),
    currencyCode: row.currencyCode,
    placedAt: row.placedAt.toISOString(),
    assignedAt: toIso(assignment?.assignedAt),
    pickedUpAt: toIso(assignment?.pickedUpAt),
    estimatedDeliveryMinutes: assignment?.estimatedDeliveryMinutes ?? null,
    deliveredAt: toIso(assignment?.deliveredAt),
    deliveryDurationSeconds: deliveryDurationSeconds(
      assignment?.pickedUpAt,
      assignment?.deliveredAt,
    ),
  };
}

function toDetailDto(row: DeliveryDetailOrderRow): DeliveryOrderDetailDto {
  const assignment = row.deliveryAssignment;

  return {
    id: row.id,
    publicId: row.publicId,
    displayReference: displayReference(row.publicId),
    status: row.status,
    assignmentStatus: assignment?.status ?? "pending",
    placedAt: row.placedAt.toISOString(),
    customerNote: row.customerNote,
    currencyCode: row.currencyCode,
    pickup: {
      outletId: row.outlet.id,
      outletCode: row.outlet.code,
      outletName: row.outlet.name,
      address: row.outlet.address,
      phone: row.outlet.phone,
      latitude: decimalToNumber(row.outlet.latitude),
      longitude: decimalToNumber(row.outlet.longitude),
    },
    drop: {
      recipientName: row.deliveryRecipient ?? row.customerName,
      contactPhone: row.deliveryPhone ?? row.customerPhone,
      line1: row.addressLine1,
      line2: row.addressLine2,
      city: row.city,
      postalCode: row.postalCode,
      instructions: row.deliveryInstructions,
      latitude: decimalToNumber(row.latitude),
      longitude: decimalToNumber(row.longitude),
    },
    items: row.items.map((item) => ({
      id: item.id,
      menuItemId: item.menuItemId,
      quantity: item.quantity,
      name: item.itemName,
      note: item.note,
      category:
        item.categoryId || item.categoryName
          ? { id: item.categoryId, name: item.categoryName }
          : null,
      kitchen: item.kitchen
        ? { id: item.kitchen.id, name: item.kitchen.name }
        : null,
      status: item.status,
      preparedAt: toIso(item.preparedAt),
      readyAt: toIso(item.readyAt),
      dispatchedAt: toIso(item.dispatchedAt),
    })),
    paymentSummary: {
      paidMinor: row.paidMinor,
      balanceDueMinor: row.balanceDueMinor,
      totalMinor: row.totalMinor,
      paidInFull: row.balanceDueMinor === 0,
    },
    paymentMethod: paymentMethodFor(row.payments[0]),
    assignment: assignment
      ? {
          id: assignment.id,
          partnerUserId: assignment.partnerUserId,
          status: assignment.status,
          notes: assignment.notes,
          assignedAt: toIso(assignment.assignedAt),
          acceptedAt: toIso(assignment.acceptedAt),
          pickedUpAt: toIso(assignment.pickedUpAt),
          estimatedDeliveryMinutes: assignment.estimatedDeliveryMinutes,
          deliveredAt: toIso(assignment.deliveredAt),
          failedAt: toIso(assignment.failedAt),
        }
      : null,
  };
}

async function resolveOutletIdForRider(input: {
  market: Market;
  outletCode: string;
}): Promise<string | null> {
  const outlet = await prisma.outlet.findFirst({
    where: { market: input.market, code: input.outletCode },
    select: { id: true },
  });

  return outlet?.id ?? null;
}

export async function getDeliveryProfile(input: {
  userId: string;
  market: Market;
}): Promise<DeliveryProfileDto> {
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
    select: {
      id: true,
      name: true,
      email: true,
      staffProfile: { select: { phone: true, isActive: true } },
      deliveryPartnerProfile: {
        select: {
          id: true,
          vehicleType: true,
          vehicleRegistration: true,
          isAvailable: true,
        },
      },
      memberships: {
        where: {
          isActive: true,
          role: "delivery_staff",
          outlet: { market: input.market },
        },
        select: {
          outlet: {
            select: { id: true, code: true, name: true },
          },
        },
      },
    },
  });

  if (!user) {
    throw new NotFoundError("User not found.");
  }

  const outlets: DeliveryProfileOutlet[] = user.memberships
    .map((membership) => membership.outlet)
    .filter((outlet): outlet is NonNullable<typeof outlet> => Boolean(outlet))
    .map((outlet) => ({ id: outlet.id, code: outlet.code, name: outlet.name }));

  const partnerProfile = user.deliveryPartnerProfile;
  const vehicle: DeliveryProfileVehicle = partnerProfile
    ? {
        type: partnerProfile.vehicleType ?? null,
        registration: partnerProfile.vehicleRegistration ?? null,
      }
    : null;

  const staffCode = partnerProfile
    ? staffCodeFor(partnerProfile.id)
    : "DL-XXXX";
  const isActive =
    (user.staffProfile?.isActive ?? true) &&
    (partnerProfile?.isAvailable ?? true) &&
    outlets.length > 0;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    staffCode,
    phone: user.staffProfile?.phone ?? null,
    isActive,
    role: "delivery_staff",
    outlets,
    vehicle,
  };
}

export async function listDeliveryStaffAvailability(input: {
  market: Market;
  outletCode: string;
}): Promise<DeliveryStaffAvailabilityDto[]> {
  const outlet = await prisma.outlet.findFirst({
    where: { market: input.market, code: input.outletCode },
    select: { id: true },
  });

  if (!outlet) {
    return [];
  }

  const [users, assignmentCounts] = await Promise.all([
    prisma.user.findMany({
      where: {
        memberships: {
          some: {
            outletId: outlet.id,
            role: "delivery_staff",
            isActive: true,
          },
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        staffProfile: { select: { phone: true, isActive: true } },
        deliveryPartnerProfile: {
          select: {
            id: true,
            vehicleType: true,
            vehicleRegistration: true,
            isAvailable: true,
          },
        },
      },
    }),
    prisma.deliveryAssignment.groupBy({
      by: ["partnerUserId"],
      where: {
        outletId: outlet.id,
        partnerUserId: { not: null },
        status: { in: activeAssignmentStatuses },
      },
      _count: { _all: true },
    }),
  ]);

  const activeCountByUserId = new Map(
    assignmentCounts
      .filter((count) => count.partnerUserId)
      .map((count) => [count.partnerUserId as string, count._count._all]),
  );

  return users
    .map((user) => {
      const partnerProfile = user.deliveryPartnerProfile;
      const vehicle: DeliveryProfileVehicle = partnerProfile
        ? {
            type: partnerProfile.vehicleType ?? null,
            registration: partnerProfile.vehicleRegistration ?? null,
          }
        : null;

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        staffCode: partnerProfile ? staffCodeFor(partnerProfile.id) : "DL-XXXX",
        phone: user.staffProfile?.phone ?? null,
        isActive:
          (user.staffProfile?.isActive ?? true) &&
          (partnerProfile?.isAvailable ?? true),
        vehicle,
        activeAssignmentCount: activeCountByUserId.get(user.id) ?? 0,
      };
    })
    .sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      if (a.activeAssignmentCount !== b.activeAssignmentCount) {
        return a.activeAssignmentCount - b.activeAssignmentCount;
      }
      return a.name.localeCompare(b.name);
    });
}

export async function listDeliveryOrdersForRider(input: {
  userId: string;
  market: Market;
  bucket: DeliveryAssignmentBucket;
  outletCode?: string;
}): Promise<DeliveryOrderCardDto[]> {
  const statuses = bucketStatuses[input.bucket];

  let outletFilter: { id: string } | undefined;
  if (input.outletCode) {
    const id = await resolveOutletIdForRider({
      market: input.market,
      outletCode: input.outletCode,
    });
    if (!id) {
      return [];
    }
    outletFilter = { id };
  }

  const orderBy: Prisma.OrderOrderByWithRelationInput[] =
    input.bucket === "completed"
      ? [{ deliveryAssignment: { deliveredAt: "desc" } }, { placedAt: "desc" }]
      : [{ deliveryAssignment: { assignedAt: "desc" } }, { placedAt: "desc" }];

  const orders = await prisma.order.findMany({
    where: {
      market: input.market,
      fulfillmentType: "delivery",
      deliveryAssignment: {
        partnerUserId: input.userId,
        status: { in: statuses },
      },
      ...(outletFilter ? { outlet: outletFilter } : {}),
    },
    include: cardOrderInclude,
    orderBy,
    take: 200,
  });

  return orders.map(toCardDto);
}

export async function getDeliveryOrderForRider(input: {
  userId: string;
  market: Market;
  orderId: string;
}): Promise<DeliveryOrderDetailDto> {
  const order = await prisma.order.findFirst({
    where: {
      id: input.orderId,
      market: input.market,
      deliveryAssignment: { partnerUserId: input.userId },
    },
    include: detailOrderInclude,
  });

  if (!order) {
    throw new NotFoundError("Delivery order not found for this rider.");
  }

  return toDetailDto(order);
}

async function loadRiderOrderContext(input: {
  userId: string;
  market: Market;
  orderId: string;
}): Promise<{ outletCode: string }> {
  const order = await prisma.order.findFirst({
    where: {
      id: input.orderId,
      market: input.market,
      deliveryAssignment: { partnerUserId: input.userId },
    },
    select: { outlet: { select: { code: true } } },
  });

  if (!order) {
    throw new NotFoundError("Delivery order not found for this rider.");
  }

  return { outletCode: order.outlet.code };
}

export async function markDeliveryPickedUpForRider(input: {
  userId: string;
  market: Market;
  orderId: string;
}): Promise<DeliveryOrderDetailDto> {
  const { outletCode } = await loadRiderOrderContext(input);

  await updateKdsDeliveryStatus({
    market: input.market,
    outletCode,
    orderId: input.orderId,
    body: { status: "picked_up" },
  });

  return getDeliveryOrderForRider(input);
}

export async function markDeliveryDeliveredForRider(input: {
  userId: string;
  market: Market;
  orderId: string;
}): Promise<DeliveryOrderDetailDto> {
  const { outletCode } = await loadRiderOrderContext(input);
  const order = await prisma.order.findFirst({
    where: {
      id: input.orderId,
      market: input.market,
      deliveryAssignment: { partnerUserId: input.userId },
    },
    include: detailOrderInclude,
  });

  if (!order) {
    throw new NotFoundError("Delivery order not found for this rider.");
  }

  if (
    paymentMethodFor(order.payments[0]) === "cod" &&
    order.balanceDueMinor > 0
  ) {
    throw new ConflictError("Confirm COD collection before delivery.");
  }

  await updateKdsDeliveryStatus({
    market: input.market,
    outletCode,
    orderId: input.orderId,
    body: { status: "completed" },
  });

  return getDeliveryOrderForRider(input);
}

export async function collectDeliveryPaymentForRider(input: {
  userId: string;
  market: Market;
  orderId: string;
}): Promise<DeliveryOrderDetailDto> {
  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: {
        id: input.orderId,
        market: input.market,
        deliveryAssignment: { partnerUserId: input.userId },
      },
      include: detailOrderInclude,
    });

    if (!order) {
      throw new NotFoundError("Delivery order not found for this rider.");
    }

    if (paymentMethodFor(order.payments[0]) !== "cod") {
      throw new ConflictError(
        "Only COD delivery payments can be collected by rider.",
      );
    }

    if (order.status === "cancelled" || order.status === "refunded") {
      throw new ConflictError("Cannot collect payment on a cancelled order.");
    }

    if (order.balanceDueMinor <= 0) {
      throw new ConflictError("Order has no remaining balance.");
    }

    const now = new Date();
    await tx.payment.create({
      data: {
        orderId: order.id,
        type: "remaining",
        status: "completed",
        gateway: "cod",
        amountMinor: order.balanceDueMinor,
        currencyCode: order.currencyCode,
        paidAt: now,
        metadata: {
          source: "delivery",
          action: "collect_cod",
          riderUserId: input.userId,
        },
      },
    });

    return tx.order.update({
      where: { id: order.id },
      data: {
        paidMinor: { increment: order.balanceDueMinor },
        balanceDueMinor: 0,
      },
      include: detailOrderInclude,
    });
  });

  return toDetailDto(updated);
}

export async function markDeliveryFailedForRider(input: {
  userId: string;
  market: Market;
  orderId: string;
  reason: string;
}): Promise<DeliveryOrderDetailDto> {
  const { outletCode } = await loadRiderOrderContext(input);

  await updateKdsDeliveryStatus({
    market: input.market,
    outletCode,
    orderId: input.orderId,
    body: { status: "failed", note: input.reason },
  });

  return getDeliveryOrderForRider(input);
}

export async function updateDeliveryEtaForRider(input: {
  userId: string;
  market: Market;
  orderId: string;
  estimatedDeliveryMinutes: number | null;
}): Promise<DeliveryOrderDetailDto> {
  const result = await prisma.deliveryAssignment.updateMany({
    where: {
      orderId: input.orderId,
      partnerUserId: input.userId,
      order: { market: input.market },
    },
    data: { estimatedDeliveryMinutes: input.estimatedDeliveryMinutes },
  });

  if (result.count === 0) {
    throw new NotFoundError("Delivery order not found for this rider.");
  }

  return getDeliveryOrderForRider(input);
}

export async function listDeliveryHistoryForRider(input: {
  userId: string;
  market: Market;
  query: DeliveryHistoryQuery;
}): Promise<DeliveryOrderCardDto[]> {
  const limit = input.query.limit ?? 50;
  const fromDate = input.query.from ? new Date(input.query.from) : undefined;
  const toDate = input.query.to ? new Date(input.query.to) : undefined;

  let outletFilter: { id: string } | undefined;
  if (input.query.outletCode) {
    const id = await resolveOutletIdForRider({
      market: input.market,
      outletCode: input.query.outletCode,
    });
    if (!id) {
      return [];
    }
    outletFilter = { id };
  }

  const assignmentWhere: Prisma.DeliveryAssignmentWhereInput = {
    partnerUserId: input.userId,
    status: { in: ["delivered", "failed"] },
  };

  if (fromDate || toDate) {
    assignmentWhere.OR = [
      {
        deliveredAt: {
          ...(fromDate ? { gte: fromDate } : {}),
          ...(toDate ? { lte: toDate } : {}),
        },
      },
      {
        failedAt: {
          ...(fromDate ? { gte: fromDate } : {}),
          ...(toDate ? { lte: toDate } : {}),
        },
      },
    ];
  }

  const orders = await prisma.order.findMany({
    where: {
      market: input.market,
      fulfillmentType: "delivery",
      deliveryAssignment: assignmentWhere,
      ...(outletFilter ? { outlet: outletFilter } : {}),
    },
    include: cardOrderInclude,
    orderBy: [
      { deliveryAssignment: { deliveredAt: "desc" } },
      { placedAt: "desc" },
    ],
    take: limit,
  });

  return orders.map(toCardDto);
}
