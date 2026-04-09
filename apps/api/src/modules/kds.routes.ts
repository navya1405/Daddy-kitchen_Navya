import { Router, type Router as ExpressRouter } from "express";
import { z } from "zod";

import { prisma } from "@repo/db";
import {
  createApiError,
  createApiSuccess,
  v0KdsSessionRequestSchema,
  v0KdsUpdateOrderItemStatusSchema,
  type OrderStatus,
} from "@repo/shared";

import { createSignedToken } from "../lib/auth-token.js";
import { hashSecret, safeEqualHex } from "../lib/security.js";
import { requireKdsAuth } from "../middleware/auth.js";

const orderItemParamSchema = z.object({
  orderItemId: z.uuid(),
});

function deriveOrderStatus(statuses: OrderStatus[]): OrderStatus {
  if (statuses.every((status) => status === "completed")) {
    return "completed";
  }

  if (statuses.some((status) => status === "preparing")) {
    return "preparing";
  }

  if (statuses.some((status) => status === "ready")) {
    return "ready";
  }

  return "placed";
}

function summarizeKitchenStatus(statuses: OrderStatus[]): OrderStatus {
  if (statuses.some((status) => status === "preparing")) {
    return "preparing";
  }

  if (statuses.some((status) => status === "ready")) {
    return "ready";
  }

  return "placed";
}

export const kdsRouter: ExpressRouter = Router();

kdsRouter.post("/kds/session", async (req, res) => {
  const payload = v0KdsSessionRequestSchema.parse(req.body);

  const branch = await prisma.branch.findUnique({
    where: { code: payload.branchCode },
    select: {
      id: true,
      code: true,
      name: true,
      kdsPinHash: true,
      isActive: true,
    },
  });

  if (!branch || !branch.isActive) {
    res
      .status(404)
      .json(createApiError("BRANCH_NOT_FOUND", "Branch not found."));
    return;
  }

  if (!safeEqualHex(hashSecret(payload.pin), branch.kdsPinHash)) {
    res.status(401).json(createApiError("INVALID_PIN", "Invalid branch PIN."));
    return;
  }

  const token = createSignedToken({
    sub: branch.id,
    tokenType: "kds",
    branchId: branch.id,
    market: req.context.market.market,
    ttlMinutes: req.context.auth.kdsTokenTtlMinutes,
    secret: req.context.env.JWT_ACCESS_SECRET,
  });

  res.json(
    createApiSuccess({
      accessToken: token,
      tokenType: "Bearer",
      branch: {
        id: branch.id,
        code: branch.code,
        name: branch.name,
      },
    }),
  );
});

kdsRouter.get("/kds/orders", requireKdsAuth, async (req, res) => {
  const branchId = req.auth?.branchId;
  if (!branchId) {
    res
      .status(401)
      .json(createApiError("UNAUTHORIZED", "Invalid KDS session scope."));
    return;
  }

  const [branch, orders] = await Promise.all([
    prisma.branch.findUnique({
      where: { id: branchId },
      select: {
        id: true,
        code: true,
        name: true,
      },
    }),
    prisma.order.findMany({
      where: {
        branchId,
        status: {
          in: ["placed", "preparing", "ready"],
        },
      },
      orderBy: { createdAt: "asc" },
      include: {
        items: {
          where: {
            status: {
              in: ["placed", "preparing", "ready"],
            },
          },
          orderBy: [
            { kitchen: { sortOrder: "asc" } },
            { kitchen: { name: "asc" } },
            { createdAt: "asc" },
          ],
          include: {
            kitchen: {
              select: {
                id: true,
                name: true,
                sortOrder: true,
              },
            },
          },
        },
      },
    }),
  ]);

  const queueOrders = orders
    .map((order) => {
      const kitchens = Object.values(
        order.items.reduce<
          Record<
            string,
            {
              id: string;
              name: string;
              sortOrder: number;
              items: Array<{
                id: string;
                menuItemId: string;
                menuItemName: string;
                quantity: number;
                status: OrderStatus;
                createdAt: Date;
                updatedAt: Date;
              }>;
            }
          >
        >((groups, item) => {
          const existing = groups[item.kitchenId] ?? {
            id: item.kitchen.id,
            name: item.kitchen.name,
            sortOrder: item.kitchen.sortOrder,
            items: [],
          };

          existing.items.push({
            id: item.id,
            menuItemId: item.menuItemId,
            menuItemName: item.menuItemName,
            quantity: item.quantity,
            status: item.status as OrderStatus,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
          });

          groups[item.kitchenId] = existing;
          return groups;
        }, {}),
      )
        .sort((left, right) =>
          left.sortOrder === right.sortOrder
            ? left.name.localeCompare(right.name)
            : left.sortOrder - right.sortOrder,
        )
        .map((kitchen) => ({
          id: kitchen.id,
          name: kitchen.name,
          status: summarizeKitchenStatus(
            kitchen.items.map((item) => item.status),
          ),
          itemCount: kitchen.items.reduce(
            (count, item) => count + item.quantity,
            0,
          ),
          items: kitchen.items,
        }));

      if (kitchens.length === 0) {
        return null;
      }

      return {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        guestName: order.guestName,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        itemCount: order.items.reduce(
          (count, item) => count + item.quantity,
          0,
        ),
        kitchens,
      };
    })
    .filter((order) => order !== null);

  res.json(
    createApiSuccess({
      branch,
      generatedAt: new Date().toISOString(),
      orders: queueOrders,
    }),
  );
});

kdsRouter.patch(
  "/kds/order-items/:orderItemId/status",
  requireKdsAuth,
  async (req, res) => {
    const { orderItemId } = orderItemParamSchema.parse(req.params);
    const payload = v0KdsUpdateOrderItemStatusSchema.parse(req.body);
    const branchId = req.auth?.branchId;

    if (!branchId) {
      res
        .status(401)
        .json(createApiError("UNAUTHORIZED", "Invalid KDS session scope."));
      return;
    }

    const orderItem = await prisma.orderItem.findUnique({
      where: { id: orderItemId },
      select: {
        id: true,
        orderId: true,
        branchId: true,
        status: true,
      },
    });

    if (!orderItem || orderItem.branchId !== branchId) {
      res
        .status(404)
        .json(
          createApiError(
            "ORDER_ITEM_NOT_FOUND",
            "Order item not found for this branch.",
          ),
        );
      return;
    }

    const updatedItem = await prisma.orderItem.update({
      where: { id: orderItem.id },
      data: {
        status: payload.status,
      },
      select: {
        id: true,
        orderId: true,
        status: true,
        updatedAt: true,
      },
    });

    const siblingStatuses = await prisma.orderItem.findMany({
      where: { orderId: orderItem.orderId },
      select: { status: true },
    });

    const nextOrderStatus = deriveOrderStatus(
      siblingStatuses.map((item) => item.status as OrderStatus),
    );

    const updatedOrder = await prisma.order.update({
      where: { id: orderItem.orderId },
      data: {
        status: nextOrderStatus,
        statusHistory: {
          create: {
            status: nextOrderStatus,
            note:
              payload.note ??
              `KDS updated item ${updatedItem.id} to ${payload.status}.`,
          },
        },
      },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        updatedAt: true,
      },
    });

    res.json(
      createApiSuccess({
        orderItem: updatedItem,
        order: updatedOrder,
      }),
    );
  },
);
