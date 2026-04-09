import { Router, type Router as ExpressRouter } from "express";

import { prisma } from "@repo/db";
import {
  createApiError,
  createApiSuccess,
  v0AdminLoginRequestSchema,
} from "@repo/shared";

import { createSignedToken } from "../lib/auth-token.js";
import { getBranchCodePrefix, isBranchCodeForMarket } from "../lib/market.js";
import { hashSecret, safeEqualHex } from "../lib/security.js";
import { requireAdminAuth } from "../middleware/auth.js";

export const adminRouter: ExpressRouter = Router();

function toAdminUser(
  user: Awaited<ReturnType<typeof readAdminUserById>> extends infer T
    ? Exclude<T, null>
    : never,
) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    branchId: user.branchId,
    branchCode: user.branch?.code ?? null,
    branchName: user.branch?.name ?? null,
  };
}

function isUserAllowedForMarket(
  user: Awaited<ReturnType<typeof readAdminUserById>> extends infer T
    ? Exclude<T, null>
    : never,
  market: "UK" | "IN",
) {
  if (user.role !== "branch_admin") {
    return true;
  }

  return Boolean(
    user.branch?.code && isBranchCodeForMarket(user.branch.code, market),
  );
}

async function readAdminUserById(id: string) {
  return prisma.staffUser.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      displayName: true,
      passwordHash: true,
      role: true,
      branchId: true,
      branch: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
    },
  });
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
          id: true,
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

  if (!isUserAllowedForMarket(user, req.context.market.market)) {
    res
      .status(403)
      .json(
        createApiError(
          "INVALID_MARKET_SCOPE",
          "This staff account does not belong to the active market.",
        ),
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
      user: toAdminUser(user),
    }),
  );
});

adminRouter.get("/admin/me", requireAdminAuth, async (req, res) => {
  const user = await readAdminUserById(req.auth!.sub);

  if (!user) {
    res
      .status(401)
      .json(createApiError("UNAUTHORIZED", "User session is invalid."));
    return;
  }

  if (!isUserAllowedForMarket(user, req.context.market.market)) {
    res
      .status(403)
      .json(
        createApiError(
          "INVALID_MARKET_SCOPE",
          "This staff account does not belong to the active market.",
        ),
      );
    return;
  }

  res.json(
    createApiSuccess({
      user: toAdminUser(user),
    }),
  );
});

adminRouter.get("/admin/branches", requireAdminAuth, async (req, res) => {
  const marketPrefix = getBranchCodePrefix(req.context.market.market);

  if (req.auth?.role === "country_super_admin") {
    const branches = await prisma.branch.findMany({
      where: {
        code: {
          startsWith: marketPrefix,
        },
      },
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
    return;
  }

  if (req.auth?.role === "branch_admin" && req.auth.branchId) {
    const branches = await prisma.branch.findMany({
      where: {
        id: req.auth.branchId,
        code: {
          startsWith: marketPrefix,
        },
      },
      select: {
        id: true,
        code: true,
        name: true,
        city: true,
        isActive: true,
      },
    });

    res.json(createApiSuccess({ branches }));
    return;
  }

  res
    .status(403)
    .json(
      createApiError("FORBIDDEN", "No branches are available for this user."),
    );
});

adminRouter.get("/admin/runtime", requireAdminAuth, (req, res) => {
  res.json(
    createApiSuccess({
      market: req.context.market.market,
      currency: req.context.market.currency,
      taxMode: req.context.market.taxMode,
      paymentProvider: req.context.market.paymentProvider,
      apiBasePath: req.context.apiBasePath,
      auth: {
        tokenTtlMinutes: req.context.auth.tokenTtlMinutes,
      },
    }),
  );
});
