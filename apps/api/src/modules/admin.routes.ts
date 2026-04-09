import { Router, type Request, type Response, type Router as ExpressRouter } from "express";
import { z } from "zod";

import { prisma } from "@repo/db";
import {
  createApiError,
  createApiSuccess,
  v0AdminCreateMenuCategorySchema,
  v0AdminCreateMenuItemSchema,
  v0AdminLoginRequestSchema,
  v0AdminSetKitchenActiveSchema,
  v0AdminSetMenuItemAvailabilitySchema,
  v0AdminUpdateBranchPinSchema,
  v0AdminUpdateMenuCategorySchema,
  v0AdminUpdateMenuItemSchema,
} from "@repo/shared";

import { createSignedToken } from "../lib/auth-token.js";
import { hashSecret, safeEqualHex } from "../lib/security.js";
import {
  assertBranchAccess,
  requireAdminAuth,
  requireRole,
} from "../middleware/auth.js";

const branchCodeParamSchema = z.object({
  branchCode: z.string().min(3).max(32),
});

const kitchenParamSchema = z.object({
  kitchenId: z.uuid(),
});

const categoryParamSchema = z.object({
  categoryId: z.uuid(),
});

const menuItemParamSchema = z.object({
  menuItemId: z.uuid(),
});

const orderParamSchema = z.object({
  orderId: z.uuid(),
});

export const adminRouter: ExpressRouter = Router();

async function resolveBranchForRequest(
  req: Request,
  res: Response,
  branchCode: string,
) {
  const branch = await prisma.branch.findUnique({
    where: { code: branchCode },
    select: {
      id: true,
      code: true,
      name: true,
      city: true,
      address: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!branch) {
    res
      .status(404)
      .json(createApiError("BRANCH_NOT_FOUND", "Branch not found."));
    return null;
  }

  if (!assertBranchAccess(req, branch.id, res)) {
    return null;
  }

  return branch;
}

async function buildBranchOverview(branchId: string) {
  const [branch, activeOrdersCount] = await Promise.all([
    prisma.branch.findUnique({
      where: { id: branchId },
      include: {
        kitchens: {
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          include: {
            categories: {
              orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
              include: {
                menuItems: {
                  orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
                },
              },
            },
          },
        },
      },
    }),
    prisma.order.count({
      where: {
        branchId,
        status: {
          in: ["placed", "preparing", "ready"],
        },
      },
    }),
  ]);

  if (!branch) {
    return null;
  }

  const categoriesCount = branch.kitchens.reduce(
    (count, kitchen) => count + kitchen.categories.length,
    0,
  );
  const menuItems = branch.kitchens.flatMap((kitchen) =>
    kitchen.categories.flatMap((category) => category.menuItems),
  );
  const availableItemsCount = menuItems.filter((item) => item.isAvailable).length;
  const activeKitchensCount = branch.kitchens.filter((kitchen) => kitchen.isActive).length;

  const recentOrders = await prisma.order.findMany({
    where: { branchId },
    orderBy: { createdAt: "desc" },
    take: 12,
    select: {
      id: true,
      orderNumber: true,
      status: true,
      guestName: true,
      currency: true,
      totalMinor: true,
      createdAt: true,
      items: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          kitchenId: true,
          menuItemName: true,
          quantity: true,
          status: true,
        },
      },
    },
  });

  return {
    branch: {
      id: branch.id,
      code: branch.code,
      name: branch.name,
      city: branch.city,
      address: branch.address,
      isActive: branch.isActive,
      createdAt: branch.createdAt,
      updatedAt: branch.updatedAt,
    },
    kitchens: branch.kitchens,
    metrics: {
      kitchensCount: branch.kitchens.length,
      activeKitchensCount,
      categoriesCount,
      menuItemsCount: menuItems.length,
      availableItemsCount,
      activeOrdersCount,
    },
    recentOrders,
  };
}

adminRouter.post("/admin/auth/login", async (req, res) => {
  const payload = v0AdminLoginRequestSchema.parse(req.body);

  const user = await prisma.staffUser.findUnique({
    where: { email: payload.email },
    select: {
      id: true,
      email: true,
      displayName: true,
      passwordHash: true,
      role: true,
      branchId: true,
      branch: {
        select: {
          code: true,
          name: true,
        },
      },
    },
  });

  if (!user || !safeEqualHex(hashSecret(payload.password), user.passwordHash)) {
    res
      .status(401)
      .json(
        createApiError("INVALID_CREDENTIALS", "Invalid email or password."),
      );
    return;
  }

  const token = createSignedToken({
    sub: user.id,
    tokenType: "admin",
    role: user.role,
    branchId: user.branchId,
    market: req.context.market.market,
    ttlMinutes: req.context.auth.tokenTtlMinutes,
    secret: req.context.env.JWT_ACCESS_SECRET,
  });

  res.json(
    createApiSuccess({
      accessToken: token,
      tokenType: "Bearer",
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        branchId: user.branchId,
        branchCode: user.branch?.code ?? null,
        branchName: user.branch?.name ?? null,
      },
    }),
  );
});

adminRouter.get("/admin/me", requireAdminAuth, async (req, res) => {
  const staffUser = await prisma.staffUser.findUnique({
    where: { id: req.auth!.sub },
    select: {
      id: true,
      email: true,
      displayName: true,
      role: true,
      branchId: true,
      branch: {
        select: {
          code: true,
          name: true,
        },
      },
    },
  });

  if (!staffUser) {
    res
      .status(401)
      .json(createApiError("UNAUTHORIZED", "User session is invalid."));
    return;
  }

  res.json(
    createApiSuccess({
      user: {
        id: staffUser.id,
        email: staffUser.email,
        displayName: staffUser.displayName,
        role: staffUser.role,
        branchId: staffUser.branchId,
        branchCode: staffUser.branch?.code ?? null,
        branchName: staffUser.branch?.name ?? null,
      },
    }),
  );
});

adminRouter.get(
  "/admin/branches",
  requireAdminAuth,
  requireRole("country_super_admin"),
  async (_req, res) => {
    const branches = await prisma.branch.findMany({
      orderBy: { code: "asc" },
      select: {
        id: true,
        code: true,
        name: true,
        city: true,
        isActive: true,
      },
    });

    res.json(createApiSuccess({ branches }));
  },
);

adminRouter.get(
  "/admin/branches/:branchCode/overview",
  requireAdminAuth,
  async (req, res) => {
    const { branchCode } = branchCodeParamSchema.parse(req.params);
    const branch = await resolveBranchForRequest(req, res, branchCode);
    if (!branch) {
      return;
    }

    const overview = await buildBranchOverview(branch.id);
    if (!overview) {
      res
        .status(404)
        .json(createApiError("BRANCH_NOT_FOUND", "Branch not found."));
      return;
    }

    res.json(createApiSuccess(overview));
  },
);

adminRouter.get(
  "/admin/branches/:branchCode/orders",
  requireAdminAuth,
  async (req, res) => {
    const { branchCode } = branchCodeParamSchema.parse(req.params);
    const branch = await resolveBranchForRequest(req, res, branchCode);
    if (!branch) {
      return;
    }

    const orders = await prisma.order.findMany({
      where: { branchId: branch.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        items: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    res.json(createApiSuccess({ branch, orders }));
  },
);

adminRouter.get(
  "/admin/branches/:branchCode/orders/:orderId",
  requireAdminAuth,
  async (req, res) => {
    const { branchCode } = branchCodeParamSchema.parse(req.params);
    const { orderId } = orderParamSchema.parse(req.params);

    const branch = await resolveBranchForRequest(req, res, branchCode);
    if (!branch) {
      return;
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        branchId: branch.id,
      },
      include: {
        items: {
          orderBy: { createdAt: "asc" },
          include: {
            kitchen: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        statusHistory: {
          orderBy: { createdAt: "desc" },
          include: {
            changedByUser: {
              select: {
                id: true,
                email: true,
                displayName: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      res.status(404).json(createApiError("ORDER_NOT_FOUND", "Order not found."));
      return;
    }

    res.json(createApiSuccess({ branch, order }));
  },
);

adminRouter.patch(
  "/admin/branches/:branchCode/kitchens/:kitchenId",
  requireAdminAuth,
  async (req, res) => {
    const { branchCode } = branchCodeParamSchema.parse(req.params);
    const { kitchenId } = kitchenParamSchema.parse(req.params);
    const payload = v0AdminSetKitchenActiveSchema.parse(req.body);

    const branch = await resolveBranchForRequest(req, res, branchCode);
    if (!branch) {
      return;
    }

    const kitchen = await prisma.kitchen.findFirst({
      where: {
        id: kitchenId,
        branchId: branch.id,
      },
      select: {
        id: true,
      },
    });

    if (!kitchen) {
      res
        .status(404)
        .json(createApiError("KITCHEN_NOT_FOUND", "Kitchen not found."));
      return;
    }

    const updatedKitchen = await prisma.kitchen.update({
      where: { id: kitchenId },
      data: { isActive: payload.isActive },
      select: {
        id: true,
        name: true,
        slug: true,
        isActive: true,
        updatedAt: true,
      },
    });

    res.json(createApiSuccess({ kitchen: updatedKitchen }));
  },
);

adminRouter.post(
  "/admin/branches/:branchCode/categories",
  requireAdminAuth,
  async (req, res) => {
    const { branchCode } = branchCodeParamSchema.parse(req.params);
    const payload = v0AdminCreateMenuCategorySchema.parse(req.body);

    const branch = await resolveBranchForRequest(req, res, branchCode);
    if (!branch) {
      return;
    }

    const kitchen = await prisma.kitchen.findFirst({
      where: {
        id: payload.kitchenId,
        branchId: branch.id,
      },
      select: {
        id: true,
      },
    });

    if (!kitchen) {
      res
        .status(404)
        .json(createApiError("KITCHEN_NOT_FOUND", "Kitchen not found."));
      return;
    }

    const category = await prisma.menuCategory.create({
      data: {
        branchId: branch.id,
        kitchenId: payload.kitchenId,
        name: payload.name,
        slug: payload.slug,
        sortOrder: payload.sortOrder,
        isActive: payload.isActive,
      },
    });

    res.status(201).json(createApiSuccess({ category }));
  },
);

adminRouter.patch(
  "/admin/categories/:categoryId",
  requireAdminAuth,
  async (req, res) => {
    const { categoryId } = categoryParamSchema.parse(req.params);
    const payload = v0AdminUpdateMenuCategorySchema.parse(req.body);

    const category = await prisma.menuCategory.findUnique({
      where: { id: categoryId },
      select: {
        id: true,
        branchId: true,
      },
    });

    if (!category) {
      res
        .status(404)
        .json(createApiError("CATEGORY_NOT_FOUND", "Category not found."));
      return;
    }

    if (!assertBranchAccess(req, category.branchId, res)) {
      return;
    }

    const updatedCategory = await prisma.menuCategory.update({
      where: { id: categoryId },
      data: payload,
    });

    res.json(createApiSuccess({ category: updatedCategory }));
  },
);

adminRouter.delete(
  "/admin/categories/:categoryId",
  requireAdminAuth,
  async (req, res) => {
    const { categoryId } = categoryParamSchema.parse(req.params);

    const category = await prisma.menuCategory.findUnique({
      where: { id: categoryId },
      select: {
        id: true,
        branchId: true,
        _count: {
          select: {
            menuItems: true,
          },
        },
      },
    });

    if (!category) {
      res
        .status(404)
        .json(createApiError("CATEGORY_NOT_FOUND", "Category not found."));
      return;
    }

    if (!assertBranchAccess(req, category.branchId, res)) {
      return;
    }

    if (category._count.menuItems > 0) {
      res.status(409).json(
        createApiError(
          "CATEGORY_NOT_EMPTY",
          "Delete or move menu items before removing this category.",
        ),
      );
      return;
    }

    await prisma.menuCategory.delete({
      where: { id: categoryId },
    });

    res.json(createApiSuccess({ deleted: true, categoryId }));
  },
);

adminRouter.post(
  "/admin/branches/:branchCode/menu-items",
  requireAdminAuth,
  async (req, res) => {
    const { branchCode } = branchCodeParamSchema.parse(req.params);
    const payload = v0AdminCreateMenuItemSchema.parse(req.body);

    const branch = await resolveBranchForRequest(req, res, branchCode);
    if (!branch) {
      return;
    }

    const [kitchen, category] = await Promise.all([
      prisma.kitchen.findFirst({
        where: {
          id: payload.kitchenId,
          branchId: branch.id,
        },
        select: { id: true },
      }),
      prisma.menuCategory.findFirst({
        where: {
          id: payload.categoryId,
          branchId: branch.id,
        },
        select: {
          id: true,
          kitchenId: true,
        },
      }),
    ]);

    if (!kitchen) {
      res
        .status(404)
        .json(createApiError("KITCHEN_NOT_FOUND", "Kitchen not found."));
      return;
    }

    if (!category || category.kitchenId !== payload.kitchenId) {
      res.status(422).json(
        createApiError(
          "INVALID_CATEGORY",
          "Category must belong to the selected kitchen.",
        ),
      );
      return;
    }

    const menuItem = await prisma.menuItem.create({
      data: {
        branchId: branch.id,
        kitchenId: payload.kitchenId,
        categoryId: payload.categoryId,
        name: payload.name,
        slug: payload.slug,
        description: payload.description,
        priceMinor: payload.priceMinor,
        currency: req.context.market.currency,
        sortOrder: payload.sortOrder,
        isAvailable: payload.isAvailable,
      },
    });

    res.status(201).json(createApiSuccess({ menuItem }));
  },
);

adminRouter.patch(
  "/admin/menu-items/:menuItemId",
  requireAdminAuth,
  async (req, res) => {
    const { menuItemId } = menuItemParamSchema.parse(req.params);
    const payload = v0AdminUpdateMenuItemSchema.parse(req.body);

    const menuItem = await prisma.menuItem.findUnique({
      where: { id: menuItemId },
      select: {
        id: true,
        branchId: true,
        kitchenId: true,
      },
    });

    if (!menuItem) {
      res
        .status(404)
        .json(createApiError("MENU_ITEM_NOT_FOUND", "Menu item not found."));
      return;
    }

    if (!assertBranchAccess(req, menuItem.branchId, res)) {
      return;
    }

    let nextKitchenId = menuItem.kitchenId;
    if (payload.categoryId) {
      const category = await prisma.menuCategory.findFirst({
        where: {
          id: payload.categoryId,
          branchId: menuItem.branchId,
        },
        select: {
          id: true,
          kitchenId: true,
        },
      });

      if (!category) {
        res
          .status(404)
          .json(createApiError("CATEGORY_NOT_FOUND", "Category not found."));
        return;
      }

      nextKitchenId = category.kitchenId;
    }

    const updatedMenuItem = await prisma.menuItem.update({
      where: { id: menuItemId },
      data: {
        ...payload,
        kitchenId: nextKitchenId,
      },
    });

    res.json(createApiSuccess({ menuItem: updatedMenuItem }));
  },
);

adminRouter.patch(
  "/admin/menu-items/:menuItemId/availability",
  requireAdminAuth,
  async (req, res) => {
    const { menuItemId } = menuItemParamSchema.parse(req.params);
    const payload = v0AdminSetMenuItemAvailabilitySchema.parse(req.body);

    const menuItem = await prisma.menuItem.findUnique({
      where: { id: menuItemId },
      select: {
        id: true,
        branchId: true,
        isAvailable: true,
      },
    });

    if (!menuItem) {
      res
        .status(404)
        .json(createApiError("MENU_ITEM_NOT_FOUND", "Menu item not found."));
      return;
    }

    if (!assertBranchAccess(req, menuItem.branchId, res)) {
      return;
    }

    const updated = await prisma.menuItem.update({
      where: { id: menuItemId },
      data: {
        isAvailable: payload.isAvailable,
      },
      select: {
        id: true,
        isAvailable: true,
        updatedAt: true,
      },
    });

    res.json(createApiSuccess({ menuItem: updated }));
  },
);

adminRouter.delete(
  "/admin/menu-items/:menuItemId",
  requireAdminAuth,
  async (req, res) => {
    const { menuItemId } = menuItemParamSchema.parse(req.params);

    const menuItem = await prisma.menuItem.findUnique({
      where: { id: menuItemId },
      select: {
        id: true,
        branchId: true,
      },
    });

    if (!menuItem) {
      res
        .status(404)
        .json(createApiError("MENU_ITEM_NOT_FOUND", "Menu item not found."));
      return;
    }

    if (!assertBranchAccess(req, menuItem.branchId, res)) {
      return;
    }

    await prisma.menuItem.delete({
      where: { id: menuItemId },
    });

    res.json(createApiSuccess({ deleted: true, menuItemId }));
  },
);

adminRouter.patch(
  "/admin/branches/:branchCode/kds-pin",
  requireAdminAuth,
  async (req, res) => {
    const { branchCode } = branchCodeParamSchema.parse(req.params);
    const payload = v0AdminUpdateBranchPinSchema.parse(req.body);

    const branch = await resolveBranchForRequest(req, res, branchCode);
    if (!branch) {
      return;
    }

    const updatedBranch = await prisma.branch.update({
      where: { id: branch.id },
      data: {
        kdsPinHash: hashSecret(payload.pin),
      },
      select: {
        id: true,
        code: true,
        updatedAt: true,
      },
    });

    res.json(createApiSuccess({ branch: updatedBranch }));
  },
);
