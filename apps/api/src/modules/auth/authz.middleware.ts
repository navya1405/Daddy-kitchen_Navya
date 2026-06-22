import { runWithPrismaContext } from "@repo/db";
import type { MembershipRole } from "@repo/db";
import type { NextFunction, Request, Response } from "express";

import { ForbiddenError } from "@/errors/forbidden-error.js";
import { requireAuthorization } from "@/lib/request.js";
import { readAuthorizationContext } from "@/modules/auth/authorization.service.js";

const skipAuthorizationContextPaths = new Set(["/livez", "/readyz", "/health"]);

export async function attachAuthorizationContext(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  if (
    skipAuthorizationContextPaths.has(req.path) ||
    Object.hasOwn(req, "authorization")
  ) {
    next();
    return;
  }

  req.authorization = await readAuthorizationContext(req);

  if (req.authorization) {
    req.requestLogger = req.requestLogger.child({
      userId: req.authorization.user.id,
    });

    req.requestLogger.debug(
      {
        event: "auth.context.loaded",
        userId: req.authorization.user.id,
        hasAdminAccess: req.authorization.hasAdminAccess,
        hasSuperAdminAccess: req.authorization.hasSuperAdminAccess,
      },
      "auth.context.loaded",
    );

    return runWithPrismaContext(
      {
        userId: req.authorization.user.id,
        market: req.context.market.market,
        requestId: req.context.requestId,
      },
      next,
    );
  }

  next();
}

export function requireSignedInUser(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  requireAuthorization(req);
  next();
}

export function requireAdminAccess(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const authorization = requireAuthorization(req);

  if (!authorization.hasAdminAccess) {
    throw new ForbiddenError(
      "Active super_admin or outlet_admin membership required.",
    );
  }

  next();
}

export function requireSuperAdminAccess(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const authorization = requireAuthorization(req);

  if (!authorization.hasSuperAdminAccess) {
    throw new ForbiddenError("Active super_admin membership required.");
  }

  next();
}

export function requireDeliveryStaff(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const authorization = requireAuthorization(req);

  const hasDeliveryStaffMembership = authorization.memberships.some(
    (membership) => membership.role === "delivery_staff",
  );

  if (!hasDeliveryStaffMembership) {
    throw new ForbiddenError("Active delivery_staff membership required.");
  }

  next();
}

export function requireOutletStaffRole(...roles: MembershipRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const authorization = requireAuthorization(req);
    const outletCode = req.params.outletCode;

    const hasOutletStaffMembership = authorization.memberships.some(
      (membership) =>
        roles.includes(membership.role) && membership.outletCode === outletCode,
    );

    if (!hasOutletStaffMembership) {
      throw new ForbiddenError("Active outlet staff membership required.");
    }

    next();
  };
}
