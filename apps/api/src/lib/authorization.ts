import type { Market, MembershipRole } from "@repo/db";
import { prisma } from "@repo/db";
import { fromNodeHeaders } from "better-auth/node";
import type { Request } from "express";

import { auth } from "./auth.js";

const adminRoles = new Set<MembershipRole>(["super_admin", "outlet_admin"]);

export type AuthorizedUser = {
  id: string;
  name: string;
  email: string;
};

export type AuthorizedMembership = {
  id: string;
  role: MembershipRole;
  outletId: string | null;
  outletCode: string | null;
  outletName: string | null;
  outletCity: string | null;
};

export type AuthorizationContext = {
  user: AuthorizedUser;
  memberships: AuthorizedMembership[];
  accessibleOutlets: Array<{
    id: string;
    code: string;
    name: string;
    city: string | null;
  }>;
  hasAdminAccess: boolean;
  hasSuperAdminAccess: boolean;
  isGlobalSuperAdmin: boolean;
};

export async function readAuthorizationContext(
  request: Request,
): Promise<AuthorizationContext | null> {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(request.headers),
  });

  if (!session?.user) {
    return null;
  }

  return readAuthorizationContextForUser(
    session.user.id,
    request.context.market.market,
  );
}

export async function readAuthorizationContextForUser(
  userId: string,
  market: Market,
): Promise<AuthorizationContext | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      memberships: {
        where: {
          isActive: true,
        },
        orderBy: [{ role: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          role: true,
          outlet: {
            select: {
              id: true,
              code: true,
              name: true,
              city: true,
              market: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    return null;
  }

  const memberships = user.memberships
    .filter(
      (membership) => !membership.outlet || membership.outlet.market === market,
    )
    .map((membership) => ({
      id: membership.id,
      role: membership.role,
      outletId: membership.outlet?.id ?? null,
      outletCode: membership.outlet?.code ?? null,
      outletName: membership.outlet?.name ?? null,
      outletCity: membership.outlet?.city ?? null,
    }));

  const adminMemberships = memberships.filter((membership) =>
    adminRoles.has(membership.role),
  );
  const hasSuperAdminAccess = adminMemberships.some(
    (membership) => membership.role === "super_admin",
  );
  const isGlobalSuperAdmin = adminMemberships.some(
    (membership) =>
      membership.role === "super_admin" && membership.outletId === null,
  );

  const accessibleOutlets = isGlobalSuperAdmin
    ? await prisma.outlet.findMany({
        where: {
          market,
        },
        orderBy: { code: "asc" },
        select: {
          id: true,
          code: true,
          name: true,
          city: true,
        },
      })
    : adminMemberships
        .filter((membership) => membership.outletId !== null)
        .map((membership) => ({
          id: membership.outletId!,
          code: membership.outletCode!,
          name: membership.outletName!,
          city: membership.outletCity,
        }))
        .filter(
          (outlet, index, outlets) =>
            outlets.findIndex((candidate) => candidate.id === outlet.id) ===
            index,
        );

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
    memberships,
    accessibleOutlets,
    hasAdminAccess: adminMemberships.length > 0,
    hasSuperAdminAccess,
    isGlobalSuperAdmin,
  };
}
