import { Router, type Router as ExpressRouter } from "express";
import { z } from "zod";

import { prisma } from "@repo/db";
import {
  createApiError,
  createApiSuccess,
  v0GuestOrderRequestSchema,
} from "@repo/shared";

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

publicRouter.post("/public/orders", async (req, res) => {
  const body = v0GuestOrderRequestSchema.parse(req.body);

  if (!isBranchCodeForMarket(body.branchCode, req.context.market.market)) {
    res
      .status(404)
      .json(createApiError("BRANCH_NOT_FOUND", "Branch not found."));
    return;
  }

  const branch = await prisma.branch.findFirst({
    where: { code: body.branchCode, isActive: true },
    select: { id: true, code: true, name: true, city: true },
  });

  if (!branch) {
    res
      .status(404)
      .json(createApiError("BRANCH_NOT_FOUND", "Branch not found."));
    return;
  }

  const menuItemIds = body.items.map((i) => i.menuItemId);
  const menuItems = await prisma.menuItem.findMany({
    where: {
      id: { in: menuItemIds },
      isAvailable: true,
      category: {
        kitchen: {
          branchId: branch.id,
          isActive: true,
        },
      },
    },
    select: {
      id: true,
      name: true,
      priceMinor: true,
      category: {
        select: {
          kitchen: {
            select: { id: true, name: true },
          },
        },
      },
    },
  });

  const menuItemMap = new Map(menuItems.map((mi) => [mi.id, mi]));
  const missingIds = menuItemIds.filter((id) => !menuItemMap.has(id));
  if (missingIds.length > 0) {
    res
      .status(400)
      .json(
        createApiError(
          "INVALID_MENU_ITEMS",
          `Invalid or unavailable menu item(s): ${missingIds.join(", ")}`,
        ),
      );
    return;
  }

  const lineItems = body.items.map((reqItem) => {
    const mi = menuItemMap.get(reqItem.menuItemId)!;
    return {
      menuItemId: mi.id,
      menuItemName: mi.name,
      kitchenId: mi.category.kitchen.id,
      quantity: reqItem.quantity,
      unitPriceMinor: mi.priceMinor,
      lineTotalMinor: mi.priceMinor * reqItem.quantity,
    };
  });

  const subtotalMinor = lineItems.reduce((s, l) => s + l.lineTotalMinor, 0);
  const taxRate = req.context.market.taxMode === "VAT" ? 0.2 : 0.05;
  const taxLabel = req.context.market.taxMode === "VAT" ? "VAT" : "GST";
  const taxMinor = Math.round(subtotalMinor * taxRate);
  const totalMinor = subtotalMinor + taxMinor;

  const timestamp = Date.now().toString(36).toUpperCase();
  const rand = Array.from({ length: 4 }, () =>
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".charAt(
      Math.floor(Math.random() * 36),
    ),
  ).join("");
  const orderNumber = `DK-${body.branchCode.toUpperCase()}-${timestamp}-${rand}`;

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderNumber,
        branchId: branch.id,
        status: "placed",
        guestName: body.guestName,
        guestPhone: body.guestPhone,
        guestEmail: body.guestEmail ?? null,
        currency: req.context.market.currency,
        taxLabel,
        paymentProvider: req.context.market.paymentProvider,
        subtotalMinor,
        taxMinor,
        totalMinor,
        items: {
          create: lineItems.map((li) => ({
            branchId: branch.id,
            kitchenId: li.kitchenId,
            menuItemId: li.menuItemId,
            menuItemName: li.menuItemName,
            quantity: li.quantity,
            unitPriceMinor: li.unitPriceMinor,
            lineTotalMinor: li.lineTotalMinor,
            status: "placed",
          })),
        },
      },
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
          select: { id: true, code: true, name: true, city: true },
        },
        items: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            menuItemName: true,
            quantity: true,
            unitPriceMinor: true,
            lineTotalMinor: true,
            kitchen: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    return created;
  });

  const kitchensInvolved = [
    ...new Map(
      order.items.map((item) => [item.kitchen.id, item.kitchen.name]),
    ).entries(),
  ].map(([id, name]) => ({ id, name }));

  res.status(201).json(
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
