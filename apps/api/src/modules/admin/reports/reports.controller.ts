import type {
  AdminReportExportQuery,
  AdminReportSalesQuery,
  AdminReportTopItemsQuery,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireAuthorization,
  requireValidatedQuery,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  exportAdminReportCsv,
  getAdminReportByBrand,
  getAdminReportItemFeedback,
  getAdminReportSummary,
  getAdminReportTopItems,
} from "@/modules/admin/reports/reports.service.js";

export async function getAdminReportSummaryController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<AdminReportSalesQuery>(req);

  return sendSuccess(
    res,
    await getAdminReportSummary(
      requireAuthorization(req),
      readRequestMarket(req),
      query,
    ),
  );
}

export async function getAdminReportTopItemsController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<AdminReportTopItemsQuery>(req);

  return sendSuccess(
    res,
    await getAdminReportTopItems(
      requireAuthorization(req),
      readRequestMarket(req),
      query,
    ),
  );
}

export async function getAdminReportByBrandController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<AdminReportSalesQuery>(req);

  return sendSuccess(
    res,
    await getAdminReportByBrand(
      requireAuthorization(req),
      readRequestMarket(req),
      query,
    ),
  );
}

export async function getAdminReportItemFeedbackController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<AdminReportSalesQuery>(req);

  return sendSuccess(
    res,
    await getAdminReportItemFeedback(
      requireAuthorization(req),
      readRequestMarket(req),
      query,
    ),
  );
}

export async function exportAdminReportController(req: Request, res: Response) {
  const query = requireValidatedQuery<AdminReportExportQuery>(req);
  const csv = await exportAdminReportCsv(
    requireAuthorization(req),
    readRequestMarket(req),
    query,
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="sales-report-export.csv"',
  );
  return res.status(200).send(csv);
}
