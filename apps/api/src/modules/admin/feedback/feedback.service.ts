import { Prisma, prisma, type Market } from "@repo/db";
import type {
  AdminFeedbackItemDetailDto,
  AdminFeedbackListDto,
  AdminFeedbackListItemDto,
  AdminFeedbackListQuery,
  AdminFeedbackReplyDto,
  AdminFeedbackReplyRequest,
  AdminFeedbackStatusFilter,
} from "@repo/shared";

import { NotFoundError } from "@/errors/not-found-error.js";
import { resolveAdminOutletId } from "@/modules/admin/catalog/helpers.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { notifyFeedbackReply } from "@/modules/notifications/notification-events.js";

function displayReference(publicId: string): string {
  return `#${publicId.slice(-6).toUpperCase()}`;
}

function statusFilterWhere(
  filter: AdminFeedbackStatusFilter,
): Prisma.CustomerFeedbackWhereInput {
  if (filter === "all") return {};
  return { status: filter };
}

function searchWhere(
  search: string | undefined,
): Prisma.CustomerFeedbackWhereInput {
  if (!search) return {};

  return {
    OR: [
      { reviewText: { contains: search, mode: Prisma.QueryMode.insensitive } },
      {
        order: {
          publicId: { contains: search, mode: Prisma.QueryMode.insensitive },
        },
      },
      {
        order: {
          customerName: {
            contains: search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
      },
    ],
  };
}

const listInclude = {
  brand: { select: { id: true, name: true } },
  order: { select: { publicId: true, customerName: true } },
  user: { select: { name: true } },
  replies: {
    orderBy: { createdAt: "asc" as const },
    include: { user: { select: { name: true } } },
  },
  items: {
    orderBy: { createdAt: "asc" as const },
    include: {
      orderItem: { select: { itemName: true } },
      menuItem: { select: { name: true } },
    },
  },
} satisfies Prisma.CustomerFeedbackInclude;

type FeedbackRow = Prisma.CustomerFeedbackGetPayload<{
  include: typeof listInclude;
}>;

function toReplyDto(
  reply: FeedbackRow["replies"][number],
): AdminFeedbackReplyDto {
  return {
    id: reply.id,
    message: reply.message,
    authorName: reply.user?.name ?? null,
    createdAt: reply.createdAt.toISOString(),
  };
}

function toListItemDto(row: FeedbackRow): AdminFeedbackListItemDto {
  return {
    id: row.id,
    orderId: row.orderId,
    orderPublicId: row.order.publicId,
    orderReference: displayReference(row.order.publicId),
    brandId: row.brandId,
    brandName: row.brand.name,
    customerName: row.user?.name ?? row.order.customerName,
    rating: row.rating,
    reviewText: row.reviewText,
    status: row.status,
    items: row.items.map((item) => ({
      id: item.id,
      orderItemId: item.orderItemId,
      menuItemId: item.menuItemId,
      itemName: item.orderItem?.itemName ?? item.menuItem?.name ?? null,
      rating: item.rating,
      reviewText: item.reviewText,
    })),
    replies: row.replies.map(toReplyDto),
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listAdminFeedback(
  authorization: AuthorizationContext,
  _market: Market,
  query: AdminFeedbackListQuery,
): Promise<AdminFeedbackListDto> {
  const outletId = resolveAdminOutletId(authorization);
  const base: Prisma.CustomerFeedbackWhereInput = { outletId };
  const where: Prisma.CustomerFeedbackWhereInput = {
    ...base,
    ...statusFilterWhere(query.status),
    ...searchWhere(query.search),
  };

  const [total, rows, all, pending, responded, hidden] = await Promise.all([
    prisma.customerFeedback.count({ where }),
    prisma.customerFeedback.findMany({
      where,
      include: listInclude,
      orderBy: [{ createdAt: "desc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.customerFeedback.count({ where: base }),
    prisma.customerFeedback.count({ where: { ...base, status: "pending" } }),
    prisma.customerFeedback.count({ where: { ...base, status: "responded" } }),
    prisma.customerFeedback.count({ where: { ...base, status: "hidden" } }),
  ]);

  return {
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    counts: { all, pending, responded, hidden },
    feedback: rows.map(toListItemDto),
  };
}

export async function replyToAdminFeedback(input: {
  authorization: AuthorizationContext;
  market: Market;
  feedbackId: string;
  body: AdminFeedbackReplyRequest;
  requestId?: string;
}): Promise<AdminFeedbackListItemDto> {
  const outletId = resolveAdminOutletId(input.authorization);
  const actorUserId = input.authorization.user.id;

  const feedback = await prisma.customerFeedback.findFirst({
    where: { id: input.feedbackId, outletId },
    select: { id: true },
  });

  if (!feedback) {
    throw new NotFoundError("Feedback not found for this outlet.");
  }

  const reply = await prisma.$transaction(async (tx) => {
    const createdReply = await tx.feedbackReply.create({
      data: {
        feedbackId: feedback.id,
        userId: actorUserId,
        message: input.body.message,
      },
    });

    // FR-123: an outlet response moves the review out of the pending queue,
    // which in turn clears it from the dashboard "Feedback Pending" count.
    await tx.customerFeedback.update({
      where: { id: feedback.id },
      data: { status: "responded" },
    });

    await tx.auditLog.create({
      data: {
        actorUserId,
        actorType: "user",
        outletId,
        market: input.market,
        module: "feedback",
        action: "REPLY_FEEDBACK",
        entityType: "CustomerFeedback",
        entityId: feedback.id,
        requestId: input.requestId ?? null,
        payload: { messageLength: input.body.message.length },
      },
    });

    return createdReply;
  });

  await notifyFeedbackReply({
    market: input.market,
    feedbackId: feedback.id,
    replyId: reply.id,
  });

  const refreshed = await prisma.customerFeedback.findFirstOrThrow({
    where: { id: feedback.id, outletId },
    include: listInclude,
  });

  return toListItemDto(refreshed);
}

export async function setAdminFeedbackHidden(input: {
  authorization: AuthorizationContext;
  market: Market;
  feedbackId: string;
  hidden: boolean;
  requestId?: string;
}): Promise<AdminFeedbackListItemDto> {
  const outletId = resolveAdminOutletId(input.authorization);
  const actorUserId = input.authorization.user.id;

  const feedback = await prisma.customerFeedback.findFirst({
    where: { id: input.feedbackId, outletId },
    select: {
      id: true,
      status: true,
      replies: { select: { id: true }, take: 1 },
    },
  });

  if (!feedback) {
    throw new NotFoundError("Feedback not found for this outlet.");
  }

  const nextStatus = input.hidden
    ? "hidden"
    : feedback.replies.length > 0
      ? "responded"
      : "pending";

  await prisma.$transaction(async (tx) => {
    await tx.customerFeedback.update({
      where: { id: feedback.id },
      data: { status: nextStatus },
    });

    await tx.auditLog.create({
      data: {
        actorUserId,
        actorType: "user",
        outletId,
        market: input.market,
        module: "feedback",
        action: input.hidden ? "HIDE_FEEDBACK" : "UNHIDE_FEEDBACK",
        entityType: "CustomerFeedback",
        entityId: feedback.id,
        requestId: input.requestId ?? null,
        payload: { previousStatus: feedback.status, nextStatus },
      },
    });
  });

  const refreshed = await prisma.customerFeedback.findFirstOrThrow({
    where: { id: feedback.id, outletId },
    include: listInclude,
  });

  return toListItemDto(refreshed);
}

const itemDetailInclude = {
  menuItem: {
    select: { id: true, name: true, brand: { select: { name: true } } },
  },
  feedback: {
    select: {
      order: { select: { publicId: true, customerName: true } },
      user: { select: { name: true } },
    },
  },
} satisfies Prisma.CustomerFeedbackItemInclude;

export async function getAdminFeedbackItemDetail(
  authorization: AuthorizationContext,
  _market: Market,
  menuItemId: string,
): Promise<AdminFeedbackItemDetailDto> {
  const outletId = resolveAdminOutletId(authorization);

  // Confirm the menu item belongs to one of this outlet's kitchens before
  // exposing any review data for it.
  const menuItem = await prisma.menuItem.findFirst({
    where: { id: menuItemId, kitchen: { outletId } },
    select: { id: true, name: true, brand: { select: { name: true } } },
  });

  if (!menuItem) {
    throw new NotFoundError("Menu item not found for this outlet.");
  }

  const rows = await prisma.customerFeedbackItem.findMany({
    where: { menuItemId, feedback: { outletId, status: { not: "hidden" } } },
    include: itemDetailInclude,
    orderBy: { createdAt: "desc" },
  });

  const histogram = { "5": 0, "4": 0, "3": 0, "2": 0, "1": 0 };
  let ratingSum = 0;
  for (const row of rows) {
    const bucket = String(row.rating) as keyof typeof histogram;
    if (bucket in histogram) {
      histogram[bucket] += 1;
    }
    ratingSum += row.rating;
  }

  const reviewCount = rows.length;
  const averageRating =
    reviewCount > 0 ? Math.round((ratingSum / reviewCount) * 10) / 10 : null;

  return {
    menuItemId: menuItem.id,
    menuItemName: menuItem.name,
    brandName: menuItem.brand?.name ?? null,
    averageRating,
    reviewCount,
    histogram,
    reviews: rows.map((row) => ({
      id: row.id,
      rating: row.rating,
      reviewText: row.reviewText,
      customerName:
        row.feedback.user?.name ?? row.feedback.order.customerName,
      orderReference: displayReference(row.feedback.order.publicId),
      createdAt: row.createdAt.toISOString(),
    })),
  };
}
