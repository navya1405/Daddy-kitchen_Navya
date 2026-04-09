import { Router, type Router as ExpressRouter } from "express";
import { z } from "zod";

import { prisma } from "@repo/db";
import {
  createApiError,
  createApiSuccess,
  v0GuestOrderRequestSchema,
} from "@repo/shared";

const publicParamsSchema = z.object({
  branchCode: z.string().min(3).max(32),
});

const orderParamsSchema = z.object({
  orderNumber: z.string().min(5).max(64),
});

const marketTaxRate = {
  UK: 0.2,
  IN: 0.05,
} as const;

const marketBranchCodePrefix = {
  UK: "uk-",
  IN: "in-",
} as const;

function isBranchCodeForMarket(branchCode: string, market: "UK" | "IN") {
  return branchCode.startsWith(marketBranchCodePrefix[market]);
}

export const publicRouter: ExpressRouter = Router();

publicRouter.get("/public/branches", async (req, res) => {
  const branchPrefix = marketBranchCodePrefix[req.context.market.market];
  const branches = await prisma.branch.findMany({
    where: {
      isActive: true,
      code: {
        startsWith: branchPrefix,
      },
    },
    orderBy: { code: "asc" },
    select: {
      id: true,
      code: true,
      name: true,
      city: true,
      address: true,
    },
  });

  res.json(createApiSuccess({ branches }));
});

publicRouter.get("/public/branches/:branchCode/menu", async (req, res) => {
  const { branchCode } = publicParamsSchema.parse(req.params);

  if (!isBranchCodeForMarket(branchCode, req.context.market.market)) {
    res
      .status(404)
      .json(createApiError("BRANCH_NOT_FOUND", "Branch not found."));
    return;
  }

  const branch = await prisma.branch.findUnique({
    where: { code: branchCode },
    include: {
      kitchens: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: {
          categories: {
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
            include: {
              menuItems: {
                where: { isAvailable: true },
                orderBy: { sortOrder: "asc" },
              },
            },
          },
        },
      },
    },
  });

  if (!branch || !branch.isActive) {
    res
      .status(404)
      .json(createApiError("BRANCH_NOT_FOUND", "Branch not found."));
    return;
  }

  res.json(
    createApiSuccess({
      branch: {
        id: branch.id,
        code: branch.code,
        name: branch.name,
        city: branch.city,
      },
      kitchens: branch.kitchens,
      market: {
        currency: req.context.market.currency,
        taxMode: req.context.market.taxMode,
        paymentProvider: req.context.market.paymentProvider,
      },
    }),
  );
});

publicRouter.post("/public/orders", async (req, res) => {
  const payload = v0GuestOrderRequestSchema.parse(req.body);

  if (!isBranchCodeForMarket(payload.branchCode, req.context.market.market)) {
    res
      .status(422)
      .json(
        createApiError(
          "INVALID_BRANCH_MARKET",
          "Selected branch does not belong to the active market.",
        ),
      );
    return;
  }

  const branch = await prisma.branch.findUnique({
    where: { code: payload.branchCode },
    select: { id: true, code: true, isActive: true },
  });

  if (!branch || !branch.isActive) {
    res
      .status(404)
      .json(createApiError("BRANCH_NOT_FOUND", "Branch not found."));
    return;
  }

  const itemIds = payload.items.map((item) => item.menuItemId);
  const menuItems = await prisma.menuItem.findMany({
    where: {
      id: { in: itemIds },
      branchId: branch.id,
      isAvailable: true,
    },
    select: {
      id: true,
      name: true,
      kitchenId: true,
      priceMinor: true,
      currency: true,
    },
  });

  if (menuItems.length !== itemIds.length) {
    res
      .status(422)
      .json(
        createApiError(
          "INVALID_MENU_ITEMS",
          "One or more menu items are invalid for this branch.",
        ),
      );
    return;
  }

  const itemById = new Map(menuItems.map((item) => [item.id, item]));
  const quantitiesByItemId = new Map<string, number>();
  for (const item of payload.items) {
    const previous = quantitiesByItemId.get(item.menuItemId) ?? 0;
    quantitiesByItemId.set(item.menuItemId, previous + item.quantity);
  }

  let subtotalMinor = 0;
  const orderItemsToCreate: Array<{
    branchId: string;
    kitchenId: string;
    menuItemId: string;
    menuItemName: string;
    quantity: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
  }> = [];

  for (const [menuItemId, quantity] of quantitiesByItemId.entries()) {
    const menuItem = itemById.get(menuItemId);
    if (!menuItem) {
      res
        .status(422)
        .json(
          createApiError(
            "INVALID_MENU_ITEMS",
            "One or more menu items are invalid for this branch.",
          ),
        );
      return;
    }

    const lineTotalMinor = menuItem.priceMinor * quantity;
    subtotalMinor += lineTotalMinor;
    orderItemsToCreate.push({
      branchId: branch.id,
      kitchenId: menuItem.kitchenId,
      menuItemId: menuItem.id,
      menuItemName: menuItem.name,
      quantity,
      unitPriceMinor: menuItem.priceMinor,
      lineTotalMinor,
    });
  }

  const taxMinor = Math.round(
    subtotalMinor * marketTaxRate[req.context.market.market],
  );
  const totalMinor = subtotalMinor + taxMinor;
  const orderNumber = `DK-${req.context.market.market}-${Date.now().toString().slice(-8)}`;

  const createdOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderNumber,
        branchId: branch.id,
        guestName: payload.guestName,
        guestPhone: payload.guestPhone,
        guestEmail: payload.guestEmail,
        currency: req.context.market.currency,
        taxLabel: req.context.market.taxMode,
        paymentProvider: req.context.market.paymentProvider,
        subtotalMinor,
        taxMinor,
        totalMinor,
      },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        currency: true,
        subtotalMinor: true,
        taxMinor: true,
        totalMinor: true,
        createdAt: true,
      },
    });

    await tx.orderItem.createMany({
      data: orderItemsToCreate.map((item) => ({
        ...item,
        orderId: order.id,
      })),
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: "placed",
        note: "Order created through public guest checkout.",
      },
    });

    return order;
  });

  res.status(201).json(
    createApiSuccess({
      order: createdOrder,
      branch: {
        id: branch.id,
        code: branch.code,
      },
      kitchensInvolved: [
        ...new Set(orderItemsToCreate.map((item) => item.kitchenId)),
      ],
    }),
  );
});

publicRouter.get("/public/orders/:orderNumber", async (req, res) => {
  const { orderNumber } = orderParamsSchema.parse(req.params);

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      currency: true,
      taxLabel: true,
      paymentProvider: true,
      subtotalMinor: true,
      taxMinor: true,
      totalMinor: true,
      guestName: true,
      createdAt: true,
      branch: {
        select: {
          id: true,
          code: true,
          name: true,
          city: true,
        },
      },
      items: {
        orderBy: {
          createdAt: "asc",
        },
        select: {
          id: true,
          menuItemName: true,
          quantity: true,
          unitPriceMinor: true,
          lineTotalMinor: true,
          kitchen: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  if (
    !order ||
    !isBranchCodeForMarket(order.branch.code, req.context.market.market)
  ) {
    res.status(404).json(createApiError("ORDER_NOT_FOUND", "Order not found."));
    return;
  }

  const kitchensInvolved = [
    ...new Map(
      order.items.map((item) => [item.kitchen.id, item.kitchen.name]),
    ).entries(),
  ].map(([id, name]) => ({ id, name }));

  res.json(
    createApiSuccess({
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        guestName: order.guestName,
        currency: order.currency,
        taxLabel: order.taxLabel,
        paymentProvider: order.paymentProvider,
        subtotalMinor: order.subtotalMinor,
        taxMinor: order.taxMinor,
        totalMinor: order.totalMinor,
        createdAt: order.createdAt,
      },
      branch: order.branch,
      kitchensInvolved,
      items: order.items.map((item) => ({
        id: item.id,
        menuItemName: item.menuItemName,
        quantity: item.quantity,
        unitPriceMinor: item.unitPriceMinor,
        lineTotalMinor: item.lineTotalMinor,
        kitchen: item.kitchen,
      })),
    }),
  );
});
