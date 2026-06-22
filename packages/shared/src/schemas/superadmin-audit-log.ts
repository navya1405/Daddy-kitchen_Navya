import { z } from "zod";

/**
 * Super Admin Audit Log (SA-28) contracts — FR-166–172.
 *
 * The audit log is READ-ONLY and append-only: every super-admin (and outlet-admin)
 * mutation writes an `AuditLog` row from its own service; this surface only reads
 * them back. The portal is COUNTRY-SCOPED — each market is a separate stack with
 * its own database, so every row in this DB belongs to this country (rows carry a
 * `market` for provenance, but some system rows have none). The viewer therefore
 * never filters by market and offers no market selector.
 *
 * 12-month retention is owned by `apps/api/src/modules/retention/`; this contract
 * is purely the read/filter/export shape.
 */

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a YYYY-MM-DD date.");

// Full-log filters (FR-171): by actor, by module, by action, by date range.
// All optional; an empty filter returns the most recent page. Paginated so the
// 12-month log stays bounded per request.
export const SuperAdminAuditLogQuerySchema = z
  .object({
    actorUserId: z.uuid().optional(),
    module: z.string().min(1).max(64).optional(),
    action: z.string().min(1).max(64).optional(),
    from: dateOnly.optional(),
    to: dateOnly.optional(),
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(100).default(25),
  })
  .superRefine((value, ctx) => {
    if (value.from && value.to && value.from > value.to) {
      ctx.addIssue({
        code: "custom",
        message: "`from` must be on or before `to`.",
        path: ["from"],
      });
    }
  });

// Export reuses the same filters (FR-172) but without pagination — the CSV spans
// the entire filtered set.
export const SuperAdminAuditLogExportQuerySchema = z
  .object({
    actorUserId: z.uuid().optional(),
    module: z.string().min(1).max(64).optional(),
    action: z.string().min(1).max(64).optional(),
    from: dateOnly.optional(),
    to: dateOnly.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.from && value.to && value.from > value.to) {
      ctx.addIssue({
        code: "custom",
        message: "`from` must be on or before `to`.",
        path: ["from"],
      });
    }
  });

export const SuperAdminAuditLogEntryDtoSchema = z.object({
  id: z.uuid(),
  // Actor identity. Null when the row was written by a system job or the actor
  // user was since removed (FK is SetNull).
  actorUserId: z.uuid().nullable(),
  actorName: z.string().nullable(),
  actorEmail: z.string().nullable(),
  // Representative role label for the actor in this country (e.g. "Super Admin",
  // "Restaurant Manager"); null for system actors.
  actorRole: z.string().nullable(),
  actorType: z.string(),
  module: z.string(),
  action: z.string(),
  entityType: z.string().nullable(),
  entityId: z.string().nullable(),
  outletName: z.string().nullable(),
  createdAt: z.string(),
});

// Distinct modules/actions present in the log, surfaced so the UI can populate
// filter dropdowns without a second round-trip.
export const SuperAdminAuditLogFacetsDtoSchema = z.object({
  modules: z.array(z.string()),
  actions: z.array(z.string()),
});

export const SuperAdminAuditLogRecentDtoSchema = z.object({
  entries: z.array(SuperAdminAuditLogEntryDtoSchema),
});

export const SuperAdminAuditLogPageDtoSchema = z.object({
  entries: z.array(SuperAdminAuditLogEntryDtoSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  facets: SuperAdminAuditLogFacetsDtoSchema,
});

export type SuperAdminAuditLogQuery = z.infer<
  typeof SuperAdminAuditLogQuerySchema
>;
export type SuperAdminAuditLogExportQuery = z.infer<
  typeof SuperAdminAuditLogExportQuerySchema
>;
export type SuperAdminAuditLogEntryDto = z.infer<
  typeof SuperAdminAuditLogEntryDtoSchema
>;
export type SuperAdminAuditLogFacetsDto = z.infer<
  typeof SuperAdminAuditLogFacetsDtoSchema
>;
export type SuperAdminAuditLogRecentDto = z.infer<
  typeof SuperAdminAuditLogRecentDtoSchema
>;
export type SuperAdminAuditLogPageDto = z.infer<
  typeof SuperAdminAuditLogPageDtoSchema
>;
