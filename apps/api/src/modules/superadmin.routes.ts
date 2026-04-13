import {
  AdminCreateOutletSchema,
  AdminGrantOutletAccessSchema,
  AdminUpdateOutletSchema,
  createApiSuccess,
  createApiError,
  type Market,
  type OutletMembershipDto,
  type OutletDto,
} from "@repo/shared";
import { prisma } from "@repo/db";
import { Router, type Router as ExpressRouter } from "express";
import {
  attachAuthorizationContext,
  requireSuperAdminAccess,
} from "../middleware/authz.js";

export const superAdminRouter: ExpressRouter = Router();

superAdminRouter.use(attachAuthorizationContext);

function mapValidationDetails(
  issues: Array<{
    path: PropertyKey[];
    message: string;
    code: string;
  }>,
) {
  return issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
    code: issue.code,
  }));
}

function toOutletDto(outlet: {
  id: string;
  code: string;
  name: string;
  market: Market;
  city: string | null;
  address: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): OutletDto {
  return {
    id: outlet.id,
    code: outlet.code,
    name: outlet.name,
    market: outlet.market,
    city: outlet.city,
    address: outlet.address,
    isActive: outlet.isActive,
    createdAt: outlet.createdAt.toISOString(),
    updatedAt: outlet.updatedAt.toISOString(),
  };
}

function toOutletMembershipDto(membership: {
  id: string;
  userId: string;
  outletId: string | null;
  role: "super_admin" | "outlet_admin" | "delivery_staff" | "kitchen_staff";
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): OutletMembershipDto {
  return {
    id: membership.id,
    userId: membership.userId,
    outletId: membership.outletId,
    role: membership.role,
    isActive: membership.isActive,
    createdAt: membership.createdAt.toISOString(),
    updatedAt: membership.updatedAt.toISOString(),
  };
}

superAdminRouter.get(
  "/superadmin/ping",
  requireSuperAdminAccess,
  (req, res) => {
    res.json(
      createApiSuccess({
        message: "Super admin route works",
        market: req.context.market.market,
        userId: req.authorization?.user.id,
      }),
    );
  },
);

superAdminRouter.get(
  "/superadmin/outlets",
  requireSuperAdminAccess,
  async (req, res) => {
    try {
      const market = req.context.market.market as Market;
      const outlets = await prisma.outlet.findMany({
        where: { market },
        orderBy: { createdAt: "desc" },
      });

      res.json(createApiSuccess(outlets.map(toOutletDto)));
    } catch {
      res
        .status(500)
        .json(createApiError("INTERNAL_ERROR", "Failed to fetch outlets"));
    }
  },
);

superAdminRouter.post(
  "/superadmin/outlets",
  requireSuperAdminAccess,
  async (req, res) => {
    const market = req.context.market.market as Market;
    const parsed = AdminCreateOutletSchema.safeParse(req.body);

    if (!parsed.success) {
      return res
        .status(400)
        .json(
          createApiError(
            "INVALID_INPUT",
            "Invalid outlet data",
            mapValidationDetails(parsed.error.issues),
          ),
        );
    }

    try {
      const existing = await prisma.outlet.findUnique({
        where: { code: parsed.data.code },
      });
      if (existing) {
        return res
          .status(409)
          .json(createApiError("CONFLICT", "Outlet code already exists"));
      }

      const outlet = await prisma.outlet.create({
        data: {
          ...parsed.data,
          market,
        },
      });

      res.status(201).json(createApiSuccess(toOutletDto(outlet)));
    } catch {
      res
        .status(500)
        .json(createApiError("INTERNAL_ERROR", "Failed to create outlet"));
    }
  },
);

superAdminRouter.put(
  "/superadmin/outlets/:id",
  requireSuperAdminAccess,
  async (req, res) => {
    const market = req.context.market.market as Market;
    const id = req.params.id as string;

    const parsed = AdminUpdateOutletSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json(
          createApiError(
            "INVALID_INPUT",
            "Invalid outlet data",
            mapValidationDetails(parsed.error.issues),
          ),
        );
    }

    try {
      const existing = await prisma.outlet.findUnique({ where: { id } });
      if (!existing || existing.market !== market) {
        return res
          .status(404)
          .json(createApiError("NOT_FOUND", "Outlet not found"));
      }

      if (parsed.data.code && parsed.data.code !== existing.code) {
        const codeCheck = await prisma.outlet.findUnique({
          where: { code: parsed.data.code },
        });
        if (codeCheck) {
          return res
            .status(409)
            .json(createApiError("CONFLICT", "Outlet code already exists"));
        }
      }

      const updated = await prisma.outlet.update({
        where: { id },
        data: parsed.data,
      });

      res.json(createApiSuccess(toOutletDto(updated)));
    } catch {
      res
        .status(500)
        .json(createApiError("INTERNAL_ERROR", "Failed to update outlet"));
    }
  },
);

superAdminRouter.delete(
  "/superadmin/outlets/:id",
  requireSuperAdminAccess,
  async (req, res) => {
    const market = req.context.market.market as Market;
    const id = req.params.id as string;

    try {
      const existing = await prisma.outlet.findUnique({ where: { id } });
      if (!existing || existing.market !== market) {
        return res
          .status(404)
          .json(createApiError("NOT_FOUND", "Outlet not found"));
      }

      await prisma.outlet.delete({ where: { id } });
      res.json(createApiSuccess({ success: true }));
    } catch {
      res
        .status(500)
        .json(createApiError("INTERNAL_ERROR", "Failed to delete outlet"));
    }
  },
);

superAdminRouter.post(
  "/superadmin/outlets/:id/admin",
  requireSuperAdminAccess,
  async (req, res) => {
    const market = req.context.market.market as Market;
    const id = req.params.id as string;

    const parsed = AdminGrantOutletAccessSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json(
          createApiError(
            "INVALID_INPUT",
            "Invalid grant access data",
            mapValidationDetails(parsed.error.issues),
          ),
        );
    }

    const { userId, role } = parsed.data;

    try {
      const outlet = await prisma.outlet.findUnique({ where: { id } });
      if (!outlet || outlet.market !== market) {
        return res
          .status(404)
          .json(createApiError("NOT_FOUND", "Outlet not found"));
      }

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        return res
          .status(404)
          .json(createApiError("NOT_FOUND", "User not found"));
      }

      const membership = await prisma.userMembership.upsert({
        where: {
          userId_role_outletId: {
            userId,
            role,
            outletId: id,
          },
        },
        update: {
          isActive: true,
        },
        create: {
          userId,
          role,
          outletId: id,
          isActive: true,
        },
      });

      res.json(createApiSuccess(toOutletMembershipDto(membership)));
    } catch {
      res
        .status(500)
        .json(createApiError("INTERNAL_ERROR", "Failed to grant access"));
    }
  },
);

superAdminRouter.get(
  "/superadmin/users",
  requireSuperAdminAccess,
  async (req, res) => {
    try {
      const users = await prisma.user.findMany({
        take: 100,
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          email: true,
        },
      });
      res.json(createApiSuccess(users));
    } catch {
      res
        .status(500)
        .json(createApiError("INTERNAL_ERROR", "Failed to fetch users"));
    }
  },
);
