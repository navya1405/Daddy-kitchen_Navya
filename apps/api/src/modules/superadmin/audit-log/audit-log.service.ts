import {
  Prisma,
  prisma,
  type Market,
  type MembershipRole,
} from "@repo/db";
import type {
  SuperAdminAuditLogEntryDto,
  SuperAdminAuditLogExportQuery,
  SuperAdminAuditLogPageDto,
  SuperAdminAuditLogQuery,
  SuperAdminAuditLogRecentDto,
} from "@repo/shared";

import { csvCell } from "@/modules/superadmin/analytics/analytics.service.js";

// The Audit Log (SA-28) is READ-ONLY: rows are written by every other module's
// mutations; this surface only reads them. The portal is COUNTRY-SCOPED — each
// market is a separate stack with its own database, so every row in this DB
// belongs to this country. Rows carry a `market` for provenance, but system jobs
// (retention, etc.) write rows with no market; we therefore include both this
// market's rows and market-less system rows, and never filter cross-market.

const RECENT_LIMIT = 16;

// Highest-privilege wins when an actor holds several memberships. Used only to
// pick a single representative role label for the actor column (FR-166).
const ROLE_PRIORITY: MembershipRole[] = [
  "super_admin",
  "owner",
  "outlet_admin",
  "kitchen_staff",
  "counter_staff",
  "delivery_staff",
  "reports_viewer",
];

// Labels mirror the Admin User Management mapping (FR-143) so the same person
// reads identically across screens.
const ROLE_LABELS: Record<MembershipRole, string> = {
  super_admin: "Super Admin",
  owner: "Owner",
  outlet_admin: "Restaurant Manager",
  kitchen_staff: "Kitchen Manager",
  counter_staff: "Counter Staff",
  delivery_staff: "Delivery Staff",
  reports_viewer: "Reports Viewer",
};

type AuditRow = Prisma.AuditLogGetPayload<{
  select: {
    id: true;
    actorUserId: true;
    actorType: true;
    module: true;
    action: true;
    entityType: true;
    entityId: true;
    createdAt: true;
    actorUser: { select: { name: true; email: true } };
    outlet: { select: { name: true } };
  };
}>;

const auditSelect = {
  id: true,
  actorUserId: true,
  actorType: true,
  module: true,
  action: true,
  entityType: true,
  entityId: true,
  createdAt: true,
  actorUser: { select: { name: true, email: true } },
  outlet: { select: { name: true } },
} satisfies Prisma.AuditLogSelect;

// Country scope: this market's rows plus market-less system rows. (Separate DB
// per country means no other market's rows can be present anyway.)
function marketScope(market: Market): Prisma.AuditLogWhereInput {
  return { OR: [{ market }, { market: null }] };
}

function dayStart(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

// `to` is inclusive of the whole calendar day, so the upper bound is the start
// of the following day (exclusive).
function dayAfter(dateStr: string): Date {
  return new Date(Date.parse(`${dateStr}T00:00:00.000Z`) + 86_400_000);
}

function buildWhere(
  market: Market,
  filters: {
    actorUserId?: string;
    module?: string;
    action?: string;
    from?: string;
    to?: string;
  },
): Prisma.AuditLogWhereInput {
  const where: Prisma.AuditLogWhereInput = marketScope(market);

  if (filters.actorUserId) where.actorUserId = filters.actorUserId;
  if (filters.module) where.module = filters.module;
  if (filters.action) where.action = filters.action;

  if (filters.from || filters.to) {
    where.createdAt = {
      ...(filters.from ? { gte: dayStart(filters.from) } : {}),
      ...(filters.to ? { lt: dayAfter(filters.to) } : {}),
    };
  }

  return where;
}

// Resolve a representative role label per actor, scoped to this country. A
// super_admin membership has no outlet; outlet roles are matched by the outlet's
// market so we never read into another country (here, the same DB).
async function resolveActorRoles(
  market: Market,
  actorUserIds: string[],
): Promise<Map<string, string>> {
  if (actorUserIds.length === 0) return new Map();

  const memberships = await prisma.userMembership.findMany({
    where: {
      userId: { in: actorUserIds },
      isActive: true,
      OR: [{ role: "super_admin" }, { outlet: { market } }],
    },
    select: { userId: true, role: true },
  });

  const best = new Map<string, MembershipRole>();
  for (const membership of memberships) {
    const current = best.get(membership.userId);
    if (
      !current ||
      ROLE_PRIORITY.indexOf(membership.role) < ROLE_PRIORITY.indexOf(current)
    ) {
      best.set(membership.userId, membership.role);
    }
  }

  return new Map(
    [...best.entries()].map(([userId, role]) => [userId, ROLE_LABELS[role]]),
  );
}

function toEntryDto(
  row: AuditRow,
  roleByUser: Map<string, string>,
): SuperAdminAuditLogEntryDto {
  return {
    id: row.id,
    actorUserId: row.actorUserId,
    actorName: row.actorUser?.name ?? null,
    actorEmail: row.actorUser?.email ?? null,
    actorRole: row.actorUserId
      ? (roleByUser.get(row.actorUserId) ?? null)
      : null,
    actorType: row.actorType,
    module: row.module,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    outletName: row.outlet?.name ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

async function entriesWithRoles(
  market: Market,
  rows: AuditRow[],
): Promise<SuperAdminAuditLogEntryDto[]> {
  const actorIds = [
    ...new Set(
      rows.map((row) => row.actorUserId).filter((id): id is string => !!id),
    ),
  ];
  const roleByUser = await resolveActorRoles(market, actorIds);
  return rows.map((row) => toEntryDto(row, roleByUser));
}

// 16 most recent entries for the settings-page panel (FR-166).
export async function getSuperAdminRecentAuditLog(
  market: Market,
): Promise<SuperAdminAuditLogRecentDto> {
  const rows = await prisma.auditLog.findMany({
    where: marketScope(market),
    orderBy: { createdAt: "desc" },
    take: RECENT_LIMIT,
    select: auditSelect,
  });
  return { entries: await entriesWithRoles(market, rows) };
}

// Distinct modules/actions present for this country, for the filter dropdowns.
async function getFacets(market: Market) {
  const [modules, actions] = await Promise.all([
    prisma.auditLog.findMany({
      where: marketScope(market),
      distinct: ["module"],
      select: { module: true },
      orderBy: { module: "asc" },
    }),
    prisma.auditLog.findMany({
      where: marketScope(market),
      distinct: ["action"],
      select: { action: true },
      orderBy: { action: "asc" },
    }),
  ]);
  return {
    modules: modules.map((row) => row.module),
    actions: actions.map((row) => row.action),
  };
}

// Full, filterable, paginated log (FR-171).
export async function getSuperAdminAuditLog(
  market: Market,
  query: SuperAdminAuditLogQuery,
): Promise<SuperAdminAuditLogPageDto> {
  const where = buildWhere(market, query);

  const [total, rows, facets] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: auditSelect,
    }),
    getFacets(market),
  ]);

  return {
    entries: await entriesWithRoles(market, rows),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.ceil(total / query.pageSize),
    facets,
  };
}

// CSV of the entire filtered set, no pagination (FR-172).
export async function exportSuperAdminAuditLogCsv(
  market: Market,
  query: SuperAdminAuditLogExportQuery,
): Promise<string> {
  const where = buildWhere(market, query);
  const rows = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: auditSelect,
  });
  const entries = await entriesWithRoles(market, rows);

  const line = (cells: (string | number | null | undefined)[]) =>
    cells.map(csvCell).join(",");
  const lines: string[] = [];
  lines.push(
    line([
      "Timestamp",
      "User",
      "Email",
      "Role",
      "Actor Type",
      "Module",
      "Action",
      "Entity Type",
      "Entity ID",
      "Outlet",
    ]),
  );
  for (const entry of entries) {
    lines.push(
      line([
        entry.createdAt,
        entry.actorName ?? "",
        entry.actorEmail ?? "",
        entry.actorRole ?? "",
        entry.actorType,
        entry.module,
        entry.action,
        entry.entityType ?? "",
        entry.entityId ?? "",
        entry.outletName ?? "",
      ]),
    );
  }
  return lines.join("\n");
}
