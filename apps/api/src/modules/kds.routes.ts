import { Router, type Router as ExpressRouter } from "express";

import { prisma } from "@repo/db";
import {
  createApiError,
  createApiSuccess,
  type OrderStatus,
  v0KdsSessionRequestSchema,
} from "@repo/shared";

import { createSignedToken } from "../lib/auth-token.js";
import { isBranchCodeForMarket } from "../lib/market.js";
import { hashSecret, safeEqualHex } from "../lib/security.js";
import { requireKdsAuth } from "../middleware/auth.js";

const openOrderStatuses: OrderStatus[] = ["placed", "preparing", "ready"];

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

  if (!isBranchCodeForMarket(payload.branchCode, req.context.market.market)) {
    res
      .status(404)
      .json(createApiError("BRANCH_NOT_FOUND", "Branch not found."));
    return;
  }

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
    prisma.branch.findFirst({
      where: {
        id: branchId,
        code: {
          startsWith: req.context.market.market.toLowerCase() + "-",
        },
      },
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
          in: openOrderStatuses,
        },
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        guestName: true,
        createdAt: true,
        updatedAt: true,
        items: {
          where: {
            status: {
              in: openOrderStatuses,
            },
          },
          orderBy: [{ kitchen: { sortOrder: "asc" } }, { createdAt: "asc" }],
          select: {
            quantity: true,
            status: true,
            kitchen: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    }),
  ]);

  if (!branch) {
    res
      .status(401)
      .json(createApiError("UNAUTHORIZED", "Invalid KDS session scope."));
    return;
  }

  const queueOrders = orders.map((order) => {
    const kitchens = Object.values(
      order.items.reduce<
        Record<
          string,
          {
            id: string;
            name: string;
            itemCount: number;
            statuses: OrderStatus[];
          }
        >
      >((groups, item) => {
        const existing = groups[item.kitchen.id] ?? {
          id: item.kitchen.id,
          name: item.kitchen.name,
          itemCount: 0,
          statuses: [],
        };

        existing.itemCount += item.quantity;
        existing.statuses.push(item.status);
        groups[item.kitchen.id] = existing;
        return groups;
      }, {}),
    ).map((kitchen) => ({
      id: kitchen.id,
      name: kitchen.name,
      status: summarizeKitchenStatus(kitchen.statuses),
      itemCount: kitchen.itemCount,
    }));

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      guestName: order.guestName,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      itemCount: order.items.reduce((count, item) => count + item.quantity, 0),
      kitchens,
    };
  });

  res.json(
    createApiSuccess({
      branch,
      generatedAt: new Date().toISOString(),
      orders: queueOrders,
    }),
  );
});
