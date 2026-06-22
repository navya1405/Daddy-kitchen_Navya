import { prisma, type Market } from "@repo/db";
import type {
  CustomerFeedbackDto,
  CustomerFeedbackEligibilityDto,
  CustomerFeedbackSubmitRequest,
} from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { requireOrderAccess } from "@/modules/orders/orders.service.js";

// Feedback is allowed only once an order reaches a fulfilled terminal state.
// Cancelled / refunded orders are never eligible.
const fulfilledOrderStatuses = ["delivered", "collected", "completed"];

type CreatedFeedback = {
  id: string;
  brandId: string;
  rating: number;
  reviewText: string | null;
  status: string;
  createdAt: Date;
  items: Array<{
    id: string;
    orderItemId: string | null;
    menuItemId: string | null;
    rating: number;
    reviewText: string | null;
  }>;
  replies?: Array<{
    id: string;
    message: string;
    createdAt: Date;
    user: { name: string | null } | null;
  }>;
};

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function toCustomerFeedbackDto(
  feedback: CreatedFeedback,
): CustomerFeedbackDto {
  return {
    id: feedback.id,
    brandId: feedback.brandId,
    rating: feedback.rating,
    reviewText: feedback.reviewText,
    status: feedback.status as CustomerFeedbackDto["status"],
    createdAt: feedback.createdAt.toISOString(),
    items: feedback.items.map((item) => ({
      id: item.id,
      orderItemId: item.orderItemId,
      menuItemId: item.menuItemId,
      rating: item.rating,
      reviewText: item.reviewText,
    })),
    replies: (feedback.replies ?? []).map((reply) => ({
      id: reply.id,
      message: reply.message,
      authorName: reply.user?.name ?? null,
      createdAt: reply.createdAt.toISOString(),
    })),
  };
}

export async function getFeedbackEligibility(input: {
  market: Market;
  publicId: string;
  authorization?: AuthorizationContext | null;
  cookieHeader?: string;
}): Promise<CustomerFeedbackEligibilityDto> {
  const order = await prisma.order.findFirst({
    where: { market: input.market, publicId: input.publicId },
    select: {
      id: true,
      publicId: true,
      userId: true,
      isGuest: true,
      status: true,
      items: { select: { brandId: true, brandName: true } },
      customerFeedback: {
        include: {
          items: { orderBy: { createdAt: "asc" } },
          replies: {
            orderBy: { createdAt: "asc" },
            include: { user: { select: { name: true } } },
          },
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

  const fulfilled = fulfilledOrderStatuses.includes(order.status);
  const feedbackByBrandId = new Map(
    order.customerFeedback.map((feedback) => [feedback.brandId, feedback]),
  );

  // One row per brand on the order; preserve first-seen brand name.
  const brandNames = new Map<string, string>();
  for (const item of order.items) {
    if (!brandNames.has(item.brandId)) {
      brandNames.set(item.brandId, item.brandName);
    }
  }

  const brands = Array.from(brandNames.entries()).map(
    ([brandId, brandName]) => {
      const feedback = feedbackByBrandId.get(brandId);
      return {
        brandId,
        brandName,
        alreadySubmitted: Boolean(feedback),
        eligible: fulfilled && !feedback,
        feedback: feedback ? toCustomerFeedbackDto(feedback) : null,
      };
    },
  );

  return {
    publicId: order.publicId,
    status: order.status,
    fulfilled,
    brands,
  };
}

export async function submitFeedback(input: {
  market: Market;
  publicId: string;
  body: CustomerFeedbackSubmitRequest;
  authorization?: AuthorizationContext | null;
  cookieHeader?: string;
}): Promise<CustomerFeedbackDto> {
  const { market, publicId, body, authorization, cookieHeader } = input;

  const order = await prisma.order.findFirst({
    where: { market, publicId },
    select: {
      id: true,
      publicId: true,
      userId: true,
      isGuest: true,
      status: true,
      outletId: true,
      items: { select: { id: true, brandId: true, menuItemId: true } },
    },
  });

  if (!order) {
    throw new NotFoundError("Order not found.");
  }

  requireOrderAccess({ order, authorization, cookieHeader });

  if (!fulfilledOrderStatuses.includes(order.status)) {
    throw new ConflictError(
      "Feedback can only be submitted once the order is fulfilled.",
    );
  }

  const orderItemsForBrand = order.items.filter(
    (item) => item.brandId === body.brandId,
  );

  if (orderItemsForBrand.length === 0) {
    throw new ValidationError("Brand does not belong to this order.", [
      { path: "brandId", message: "Brand is not part of this order." },
    ]);
  }

  const orderItemsById = new Map(order.items.map((item) => [item.id, item]));

  const feedbackItems = (body.items ?? []).map((item) => {
    const orderItem = orderItemsById.get(item.orderItemId);

    if (!orderItem || orderItem.brandId !== body.brandId) {
      throw new ValidationError(
        "One or more rated items do not belong to this brand on the order.",
        [
          {
            path: "items",
            message: `Invalid orderItemId ${item.orderItemId}.`,
          },
        ],
      );
    }

    return {
      orderItemId: orderItem.id,
      menuItemId: orderItem.menuItemId,
      rating: item.rating,
      reviewText: item.reviewText ?? null,
    };
  });

  const feedback = await prisma.$transaction(async (tx) => {
    const existing = await tx.customerFeedback.findUnique({
      where: { orderId_brandId: { orderId: order.id, brandId: body.brandId } },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictError(
        "This brand has already been reviewed for this order.",
      );
    }

    try {
      return await tx.customerFeedback.create({
        data: {
          orderId: order.id,
          userId: authorization?.user.id ?? null,
          outletId: order.outletId,
          brandId: body.brandId,
          rating: body.rating,
          reviewText: body.reviewText ?? null,
          status: "pending",
          items: { create: feedbackItems },
        },
        include: { items: { orderBy: { createdAt: "asc" } } },
      });
    } catch (error) {
      // Race against the @@unique([orderId, brandId]) constraint.
      if (isUniqueConstraintError(error)) {
        throw new ConflictError(
          "This brand has already been reviewed for this order.",
        );
      }
      throw error;
    }
  });

  return toCustomerFeedbackDto(feedback);
}
