import { Router, type Router as ExpressRouter } from "express";

import { createApiSuccess } from "@repo/shared";

import {
  attachAuthorizationContext,
  requireAdminAccess,
  requireSignedInUser,
  requireSuperAdminAccess,
} from "../middleware/authz.js";

export const protectedRouter: ExpressRouter = Router();

protectedRouter.use(attachAuthorizationContext);

protectedRouter.get("/account/me", requireSignedInUser, (req, res) => {
  const authorization = req.authorization!;

  res.json(
    createApiSuccess({
      message: "Signed-in customer session is active.",
      market: req.context.market.market,
      user: authorization.user,
      memberships: authorization.memberships.map((membership) => ({
        id: membership.id,
        role: membership.role,
        outletCode: membership.outletCode,
        outletName: membership.outletName,
      })),
    }),
  );
});

protectedRouter.get("/admin/dashboard", requireAdminAccess, (req, res) => {
  const authorization = req.authorization!;

  res.json(
    createApiSuccess({
      message: "Admin authorization passed. Dummy admin data is ready.",
      market: req.context.market.market,
      role: authorization.hasSuperAdminAccess ? "super_admin" : "outlet_admin",
      user: authorization.user,
      accessibleOutlets: authorization.accessibleOutlets,
      permissions: [
        "menu:read",
        "orders:read",
        "outlets:read",
        authorization.hasSuperAdminAccess ? "market:manage" : "outlet:manage",
      ],
    }),
  );
});

protectedRouter.get(
  "/superadmin/dashboard",
  requireSuperAdminAccess,
  (req, res) => {
    const authorization = req.authorization!;

    res.json(
      createApiSuccess({
        message:
          "Super admin authorization passed. Dummy control-center data is ready.",
        market: req.context.market.market,
        role: "super_admin",
        user: authorization.user,
        accessibleOutlets: authorization.accessibleOutlets,
        controls: [
          "market:overview",
          "outlets:assign",
          "memberships:manage",
          "feature-flags:write",
        ],
      }),
    );
  },
);
