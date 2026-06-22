import { Prisma, prisma, type Market, type MembershipRole } from "@repo/db";
import type {
  SuperAdminAdminUserDto,
  SuperAdminAdminUserRole,
  SuperAdminCreateAdminUserInput,
  SuperAdminUpdateAdminUserInput,
} from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import {
  notifyAdminAccessGranted,
  notifyStaffRoleChanged,
  notifyStaffRoleDeactivated,
} from "@/modules/notifications/notification-events.js";

// The Super Admin portal is COUNTRY-SCOPED: each market runs as a separate stack
// with its own database, so every query here is scoped to the one market
// resolved from the request context. Admin users are cross-OUTLET (one country
// has many outlets) but never cross-market.

// Roles a super admin manages through this screen (FR-143). See the shared
// schema for the SRS-label mapping (Restaurant Manager / Kitchen Manager /
// Reports Viewer). super_admin is intentionally excluded — it is not granted
// from here.
const ADMIN_USER_ROLES: SuperAdminAdminUserRole[] = [
  "outlet_admin",
  "kitchen_staff",
  "reports_viewer",
];

const adminUserRoleSet = new Set<MembershipRole>(ADMIN_USER_ROLES);

const membershipInclude = {
  user: { select: { id: true, name: true, email: true, emailVerified: true } },
  outlet: { select: { code: true, name: true, market: true } },
} satisfies Prisma.UserMembershipInclude;

type MembershipRow = Prisma.UserMembershipGetPayload<{
  include: typeof membershipInclude;
}>;

type AuditClient = Pick<Prisma.TransactionClient, "auditLog">;

function compactPayload(
  value: Record<string, unknown>,
): Prisma.InputJsonObject {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as Prisma.InputJsonObject;
}

async function writeAuditLog(input: {
  client: AuditClient;
  authorization: AuthorizationContext;
  market: Market;
  action: string;
  entityId: string;
  outletId: string | null;
  requestId?: string;
  payload?: Prisma.InputJsonObject;
}) {
  await input.client.auditLog.create({
    data: {
      actorUserId: input.authorization.user.id,
      actorType: "user",
      outletId: input.outletId,
      market: input.market,
      module: "superadmin-admin-users",
      action: input.action,
      entityType: "UserMembership",
      entityId: input.entityId,
      requestId: input.requestId ?? null,
      payload: input.payload,
    },
  });
}

function isAdminUserRole(
  role: MembershipRole,
): role is SuperAdminAdminUserRole {
  return adminUserRoleSet.has(role);
}

function toAdminUserDto(row: MembershipRow): SuperAdminAdminUserDto {
  if (!isAdminUserRole(row.role)) {
    throw new NotFoundError("Admin user not found.");
  }

  return {
    id: row.id,
    userId: row.userId,
    name: row.user.name,
    email: row.user.email,
    emailVerified: row.user.emailVerified,
    role: row.role,
    outletId: row.outletId,
    outletCode: row.outlet?.code ?? null,
    outletName: row.outlet?.name ?? null,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

// An assignment belongs to this country when its outlet is in-market, or when it
// is a country-wide (null-outlet) assignment.
function membershipMarketWhere(market: Market): Prisma.UserMembershipWhereInput {
  return { OR: [{ outletId: null }, { outlet: { market } }] };
}

async function requireOutletInMarket(
  outletId: string | null | undefined,
  market: Market,
): Promise<string | null> {
  if (!outletId) return null;

  const outlet = await prisma.outlet.findFirst({
    where: { id: outletId, market },
    select: { id: true },
  });

  if (!outlet) throw new NotFoundError("Outlet not found for this market.");
  return outlet.id;
}

async function requireAdminUserMembership(
  market: Market,
  id: string,
): Promise<MembershipRow> {
  const row = await prisma.userMembership.findFirst({
    where: { id, role: { in: ADMIN_USER_ROLES }, ...membershipMarketWhere(market) },
    include: membershipInclude,
  });

  if (!row) throw new NotFoundError("Admin user not found.");
  return row;
}

// Find-or-create the user the assignment will hang off, keyed by email. We do
// not invent a password — admin users sign in via the same auth flow as anyone
// else once they verify their email / set credentials.
async function resolveAdminUser(
  client: Pick<Prisma.TransactionClient, "user">,
  email: string,
  name: string,
): Promise<{ id: string }> {
  const existing = await client.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) return existing;

  return client.user.create({
    data: { name, email, emailVerified: false },
    select: { id: true },
  });
}

export async function listSuperAdminAdminUsers(
  market: Market,
): Promise<SuperAdminAdminUserDto[]> {
  const rows = await prisma.userMembership.findMany({
    where: { role: { in: ADMIN_USER_ROLES }, ...membershipMarketWhere(market) },
    include: membershipInclude,
    orderBy: [
      { isActive: "desc" },
      { user: { name: "asc" } },
      { createdAt: "desc" },
    ],
  });

  return rows.map(toAdminUserDto);
}

export async function createSuperAdminAdminUser(input: {
  authorization: AuthorizationContext;
  market: Market;
  input: SuperAdminCreateAdminUserInput;
  requestId?: string;
}): Promise<SuperAdminAdminUserDto> {
  const outletId = await requireOutletInMarket(input.input.outletId, input.market);

  const membershipId = await prisma.$transaction(async (tx) => {
    const user = await resolveAdminUser(tx, input.input.email, input.input.name);

    const existing = await tx.userMembership.findFirst({
      where: { userId: user.id, role: input.input.role, outletId },
      select: { id: true },
    });

    const membership = existing
      ? await tx.userMembership.update({
          where: { id: existing.id },
          data: { isActive: true },
          select: { id: true },
        })
      : await tx.userMembership.create({
          data: {
            userId: user.id,
            role: input.input.role,
            outletId,
            isActive: true,
          },
          select: { id: true },
        });

    await writeAuditLog({
      client: tx,
      authorization: input.authorization,
      market: input.market,
      action: "CREATE_ADMIN_USER",
      entityId: membership.id,
      outletId,
      requestId: input.requestId,
      payload: compactPayload({
        userEmail: input.input.email,
        role: input.input.role,
        outletId,
      }),
    });

    return membership.id;
  });

  void notifyAdminAccessGranted({ market: input.market, membershipId });

  const row = await requireAdminUserMembership(input.market, membershipId);
  return toAdminUserDto(row);
}

export async function updateSuperAdminAdminUser(input: {
  authorization: AuthorizationContext;
  market: Market;
  id: string;
  input: SuperAdminUpdateAdminUserInput;
  requestId?: string;
}): Promise<SuperAdminAdminUserDto> {
  const existing = await requireAdminUserMembership(input.market, input.id);

  const nextRole = input.input.role ?? existing.role;
  const nextOutletId =
    input.input.outletId === undefined
      ? existing.outletId
      : await requireOutletInMarket(input.input.outletId, input.market);

  // Changing role/outlet must not collide with another assignment for the same
  // user (the (userId, role, outletId) tuple is unique).
  if (nextRole !== existing.role || nextOutletId !== existing.outletId) {
    const clash = await prisma.userMembership.findFirst({
      where: {
        userId: existing.userId,
        role: nextRole,
        outletId: nextOutletId,
        NOT: { id: existing.id },
      },
      select: { id: true },
    });

    if (clash) {
      throw new ConflictError(
        "This user already has an assignment with that role and outlet.",
      );
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const membership = await tx.userMembership.update({
      where: { id: existing.id },
      data: {
        role: input.input.role ?? undefined,
        outletId:
          input.input.outletId === undefined ? undefined : nextOutletId,
        isActive: input.input.isActive ?? undefined,
      },
      include: membershipInclude,
    });

    await writeAuditLog({
      client: tx,
      authorization: input.authorization,
      market: input.market,
      action: "UPDATE_ADMIN_USER",
      entityId: membership.id,
      outletId: membership.outletId,
      requestId: input.requestId,
      payload: compactPayload({
        userEmail: membership.user.email,
        patch: input.input,
      }),
    });

    return membership;
  });

  const wasDeactivated = existing.isActive && updated.isActive === false;
  void (wasDeactivated
    ? notifyStaffRoleDeactivated({
        market: input.market,
        membershipId: updated.id,
      })
    : notifyStaffRoleChanged({
        market: input.market,
        membershipId: updated.id,
      }));

  return toAdminUserDto(updated);
}

export async function deactivateSuperAdminAdminUser(input: {
  authorization: AuthorizationContext;
  market: Market;
  id: string;
  requestId?: string;
}): Promise<SuperAdminAdminUserDto> {
  const existing = await requireAdminUserMembership(input.market, input.id);

  const updated = await prisma.$transaction(async (tx) => {
    const membership = await tx.userMembership.update({
      where: { id: existing.id },
      data: { isActive: false },
      include: membershipInclude,
    });

    await writeAuditLog({
      client: tx,
      authorization: input.authorization,
      market: input.market,
      action: "DEACTIVATE_ADMIN_USER",
      entityId: membership.id,
      outletId: membership.outletId,
      requestId: input.requestId,
      payload: compactPayload({ userEmail: membership.user.email }),
    });

    return membership;
  });

  void notifyStaffRoleDeactivated({
    market: input.market,
    membershipId: updated.id,
  });

  return toAdminUserDto(updated);
}
