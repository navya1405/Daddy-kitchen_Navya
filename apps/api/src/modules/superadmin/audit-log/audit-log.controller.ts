import type {
  SuperAdminAuditLogExportQuery,
  SuperAdminAuditLogQuery,
} from "@repo/shared";
import type { Request, Response } from "express";

import { readRequestMarket, requireValidatedQuery } from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  exportSuperAdminAuditLogCsv,
  getSuperAdminAuditLog,
  getSuperAdminRecentAuditLog,
} from "@/modules/superadmin/audit-log/audit-log.service.js";

export async function getSuperAdminRecentAuditLogController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await getSuperAdminRecentAuditLog(readRequestMarket(req)),
  );
}

export async function getSuperAdminAuditLogController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminAuditLogQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminAuditLog(readRequestMarket(req), query),
  );
}

export async function exportSuperAdminAuditLogController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminAuditLogExportQuery>(req);
  const csv = await exportSuperAdminAuditLogCsv(readRequestMarket(req), query);

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="superadmin-audit-log.csv"`,
  );
  return res.status(200).send(csv);
}
