import type { Market, MembershipRole } from "@repo/db";
import { prisma } from "@repo/db";

const adminRoles = new Set<MembershipRole>(["super_admin", "outlet_admin"]);

export type AdminAuthState = {
  user: {
    id: string;
    name: string;
    email: string;
  };
  memberships: Array<{
    id: string;
    role: MembershipRole;
    outletId: string | null;
    outletCode: string | null;
    outletName: string | null;
    outletCity: string | null;
    market: Market | null;
  }>;
  accessibleOutlets: Array<{
    id: string;
    code: string;
    name: string;
    city: string | null;
    isActive: boolean;
  }>;
  hasAdminAccess: boolean;
  hasSuperAdminAccess: boolean;
  isGlobalAdmin: boolean;
};

export async function readAdminAuthState(
  userId: string,
  market: Market,
): Promise<AdminAuthState | null> {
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
              isActive: true,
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
      market: membership.outlet?.market ?? null,
    }));

  const adminMemberships = memberships.filter((membership) =>
    adminRoles.has(membership.role),
  );
  const isGlobalAdmin = adminMemberships.some(
    (membership) =>
      membership.role === "super_admin" && membership.outletId === null,
  );
  const hasSuperAdminAccess = adminMemberships.some(
    (membership) => membership.role === "super_admin",
  );

  const accessibleOutlets = isGlobalAdmin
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
          isActive: true,
        },
      })
    : adminMemberships
        .filter((membership) => membership.outletId !== null)
        .map((membership) => ({
          id: membership.outletId!,
          code: membership.outletCode!,
          name: membership.outletName!,
          city: membership.outletCity,
          isActive: true,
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
    isGlobalAdmin,
  };
}

export type SafeAdminAuthStateResult =
  | { status: "ok"; authState: AdminAuthState | null }
  | { status: "unavailable"; message: string };

export async function readAdminAuthStateSafely(
  userId: string,
  market: Market,
): Promise<SafeAdminAuthStateResult> {
  try {
    return {
      status: "ok",
      authState: await readAdminAuthState(userId, market),
    };
  } catch {
    return {
      status: "unavailable",
      message:
        "Authorization data is temporarily unavailable. Check that the database is running and try again.",
    };
  }
}
