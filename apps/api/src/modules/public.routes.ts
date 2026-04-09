import { Router, type Router as ExpressRouter } from "express";
import { z } from "zod";

import { prisma } from "@repo/db";
import { createApiError, createApiSuccess } from "@repo/shared";

import { getBranchCodePrefix, isBranchCodeForMarket } from "../lib/market.js";

const publicParamsSchema = z.object({
  branchCode: z.string().min(3).max(32),
});

const orderParamsSchema = z.object({
  orderNumber: z.string().min(5).max(64),
});

export const publicRouter: ExpressRouter = Router();

publicRouter.get("/public/branches", async (req, res) => {
  const branches = await prisma.branch.findMany({
    where: {
      isActive: true,
      code: {
        startsWith: getBranchCodePrefix(req.context.market.market),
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

  const branch = await prisma.branch.findFirst({
    where: {
      code: branchCode,
      isActive: true,
    },
    select: {
      id: true,
      code: true,
      name: true,
      city: true,
      kitchens: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          categories: {
            where: { isActive: true },
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
            select: {
              id: true,
              name: true,
              slug: true,
              menuItems: {
                where: { isAvailable: true },
                orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
                select: {
                  id: true,
                  name: true,
                  description: true,
                  priceMinor: true,
                  currency: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!branch) {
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
