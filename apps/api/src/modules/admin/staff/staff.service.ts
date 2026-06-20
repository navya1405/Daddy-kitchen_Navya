import type {
  AdminCreateStaffRoleAssignmentInput,
  AdminStaffRole,
  AdminStaffRoleAssignmentDto,
  AdminStaffUserDto,
  AdminUpdateStaffRoleAssignmentInput,
} from "@repo/shared";
import { prisma, type Market, type UserMembership } from "@repo/db";

import { ForbiddenError } from "@/errors/forbidden-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import {
  notifyStaffRoleAssigned,
  notifyStaffRoleChanged,
  notifyStaffRoleDeactivated,
} from "@/modules/notifications/notification-events.js";

const staffRoles: AdminStaffRole[] = [
  "kitchen_staff",
  "counter_staff",
  "delivery_staff",
];

export async function listAdminStaffUsers(input: {
  authorization: AuthorizationContext;
  search?: string;
}): Promise<AdminStaffUserDto[]> {
  const outletIds = getAccessibleOutletIds(input.authorization);
  const search = input.search?.trim();

  const users = await prisma.user.findMany({
    where: {
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ name: "asc" }, { email: "asc" }],
    take: 100,
    select: {
      id: true,
      name: true,
      email: true,
      memberships: {
        where: {
          role: { in: staffRoles },
          outletId: { in: outletIds },
        },
        select: {
          id: true,
          outletId: true,
          role: true,
          isActive: true,
          outlet: {
            select: {
              code: true,
              name: true,
            },
          },
        },
      },
    },
  });

  return users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    memberships: user.memberships.map((membership) => ({
      id: membership.id,
      outletId: membership.outletId,
      outletCode: membership.outlet?.code ?? null,
      outletName: membership.outlet?.name ?? null,
      role: membership.role,
      isActive: membership.isActive,
    })),
  }));
}

export async function listAdminStaffRoleAssignments(input: {
  authorization: AuthorizationContext;
  market: Market;
}): Promise<AdminStaffRoleAssignmentDto[]> {
  const outletIds = getAccessibleOutletIds(input.authorization);
  const memberships = await prisma.userMembership.findMany({
    where: {
      role: { in: staffRoles },
      outletId: { in: outletIds },
      outlet: { market: input.market },
    },
    orderBy: [{ outlet: { code: "asc" } }, { user: { name: "asc" } }],
    include: staffAssignmentInclude,
  });

  return memberships.map(toStaffRoleAssignmentDto);
}

export async function createAdminStaffRoleAssignment(input: {
  authorization: AuthorizationContext;
  market: Market;
  body: AdminCreateStaffRoleAssignmentInput;
}): Promise<AdminStaffRoleAssignmentDto> {
  const outletId = resolveWritableOutletId(
    input.authorization,
    input.body.outletId,
  );
  await requireOutletInMarket(outletId, input.market);
  await requireUser(input.body.userId);

  const membership = await prisma.userMembership.upsert({
    where: {
      userId_role_outletId: {
        userId: input.body.userId,
        role: input.body.role,
        outletId,
      },
    },
    update: {
      isActive: true,
    },
    create: {
      userId: input.body.userId,
      outletId,
      role: input.body.role,
      isActive: true,
    },
    include: staffAssignmentInclude,
  });

  void notifyStaffRoleAssigned({
    market: input.market,
    membershipId: membership.id,
  });

  return toStaffRoleAssignmentDto(membership);
}

export async function updateAdminStaffRoleAssignment(input: {
  authorization: AuthorizationContext;
  market: Market;
  assignmentId: string;
  body: AdminUpdateStaffRoleAssignmentInput;
}): Promise<AdminStaffRoleAssignmentDto> {
  const existing = await prisma.userMembership.findUnique({
    where: { id: input.assignmentId },
    include: staffAssignmentInclude,
  });

  requireStaffMembershipAccess(existing, input.authorization, input.market);

  if (!input.body.role || input.body.role === existing.role) {
    const updated = await prisma.userMembership.update({
      where: { id: existing.id },
      data: { isActive: input.body.isActive ?? existing.isActive },
      include: staffAssignmentInclude,
    });

    if (existing.isActive && updated.isActive === false) {
      void notifyStaffRoleDeactivated({
        market: input.market,
        membershipId: updated.id,
      });
    }

    return toStaffRoleAssignmentDto(updated);
  }

  const matchingTarget = await prisma.userMembership.findUnique({
    where: {
      userId_role_outletId: {
        userId: existing.userId,
        role: input.body.role,
        outletId: existing.outletId!,
      },
    },
    include: staffAssignmentInclude,
  });

  if (matchingTarget) {
    const [, updated] = await prisma.$transaction([
      prisma.userMembership.update({
        where: { id: existing.id },
        data: { isActive: false },
      }),
      prisma.userMembership.update({
        where: { id: matchingTarget.id },
        data: { isActive: input.body.isActive ?? true },
        include: staffAssignmentInclude,
      }),
    ]);

    void notifyStaffRoleChanged({
      market: input.market,
      membershipId: updated.id,
    });

    return toStaffRoleAssignmentDto(updated);
  }

  const updated = await prisma.userMembership.update({
    where: { id: existing.id },
    data: {
      role: input.body.role,
      isActive: input.body.isActive ?? existing.isActive,
    },
    include: staffAssignmentInclude,
  });

  void notifyStaffRoleChanged({
    market: input.market,
    membershipId: updated.id,
  });

  return toStaffRoleAssignmentDto(updated);
}

export async function deactivateAdminStaffRoleAssignment(input: {
  authorization: AuthorizationContext;
  market: Market;
  assignmentId: string;
}): Promise<{ success: true }> {
  const existing = await prisma.userMembership.findUnique({
    where: { id: input.assignmentId },
    include: staffAssignmentInclude,
  });

  requireStaffMembershipAccess(existing, input.authorization, input.market);

  await prisma.userMembership.update({
    where: { id: existing.id },
    data: { isActive: false },
  });

  void notifyStaffRoleDeactivated({
    market: input.market,
    membershipId: existing.id,
  });

  return { success: true };
}

const staffAssignmentInclude = {
  user: {
    select: {
      name: true,
      email: true,
    },
  },
  outlet: {
    select: {
      code: true,
      name: true,
      market: true,
    },
  },
} as const;

function getAccessibleOutletIds(authorization: AuthorizationContext) {
  return authorization.accessibleOutlets.map((outlet) => outlet.id);
}

function resolveWritableOutletId(
  authorization: AuthorizationContext,
  outletId: string | undefined,
) {
  const outletIds = getAccessibleOutletIds(authorization);

  if (outletId) {
    if (!outletIds.includes(outletId)) {
      throw new ForbiddenError("You do not have access to this outlet.");
    }

    return outletId;
  }

  if (outletIds.length === 1) {
    return outletIds[0]!;
  }

  throw new ValidationError(
    "outletId is required when multiple outlets are accessible.",
  );
}

async function requireOutletInMarket(outletId: string, market: Market) {
  const outlet = await prisma.outlet.findUnique({
    where: { id: outletId },
    select: { id: true, market: true },
  });

  if (!outlet || outlet.market !== market) {
    throw new NotFoundError("Outlet not found.");
  }
}

async function requireUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });

  if (!user) {
    throw new NotFoundError("User not found.");
  }
}

function requireStaffMembershipAccess(
  membership:
    | (UserMembership & {
        user: { name: string; email: string };
        outlet: { code: string; name: string; market: Market } | null;
      })
    | null,
  authorization: AuthorizationContext,
  market: Market,
): asserts membership is UserMembership & {
  user: { name: string; email: string };
  outlet: { code: string; name: string; market: Market };
} {
  if (!membership || !staffRoles.includes(membership.role as AdminStaffRole)) {
    throw new NotFoundError("Staff role assignment not found.");
  }

  if (!membership.outlet || membership.outlet.market !== market) {
    throw new NotFoundError("Staff role assignment not found.");
  }

  if (!getAccessibleOutletIds(authorization).includes(membership.outletId!)) {
    throw new ForbiddenError("You do not have access to this outlet.");
  }
}

function toStaffRoleAssignmentDto(
  membership: UserMembership & {
    user: { name: string; email: string };
    outlet: { code: string; name: string; market: Market } | null;
  },
): AdminStaffRoleAssignmentDto {
  if (
    !membership.outlet ||
    !staffRoles.includes(membership.role as AdminStaffRole)
  ) {
    throw new NotFoundError("Staff role assignment not found.");
  }

  return {
    id: membership.id,
    userId: membership.userId,
    userName: membership.user.name,
    userEmail: membership.user.email,
    outletId: membership.outletId!,
    outletCode: membership.outlet.code,
    outletName: membership.outlet.name,
    role: membership.role as AdminStaffRole,
    isActive: membership.isActive,
    createdAt: membership.createdAt.toISOString(),
    updatedAt: membership.updatedAt.toISOString(),
  };
}
