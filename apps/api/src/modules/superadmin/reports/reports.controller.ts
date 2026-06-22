import type {
  SuperAdminSalesReportExportQuery,
  SuperAdminSalesReportQuery,
} from "@repo/shared";
import type { Request, Response } from "express";

import { readRequestMarket, requireValidatedQuery } from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  exportSuperAdminSalesReportCsv,
  getSuperAdminSalesReportByBrand,
  getSuperAdminSalesReportFeedbackByBrand,
  getSuperAdminSalesReportKpis,
  getSuperAdminSalesReportPreorderSummary,
  getSuperAdminSalesReportStorePerformance,
  getSuperAdminSalesReportTopItems,
} from "@/modules/superadmin/reports/reports.service.js";

export async function getSuperAdminSalesReportKpisController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminSalesReportQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminSalesReportKpis(readRequestMarket(req), query),
  );
}

export async function getSuperAdminSalesReportByBrandController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminSalesReportQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminSalesReportByBrand(readRequestMarket(req), query),
  );
}

export async function getSuperAdminSalesReportTopItemsController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminSalesReportQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminSalesReportTopItems(readRequestMarket(req), query),
  );
}

export async function getSuperAdminSalesReportStorePerformanceController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminSalesReportQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminSalesReportStorePerformance(readRequestMarket(req), query),
  );
}

export async function getSuperAdminSalesReportFeedbackByBrandController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminSalesReportQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminSalesReportFeedbackByBrand(readRequestMarket(req), query),
  );
}

export async function getSuperAdminSalesReportPreorderSummaryController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminSalesReportQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminSalesReportPreorderSummary(readRequestMarket(req), query),
  );
}

export async function exportSuperAdminSalesReportController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminSalesReportExportQuery>(req);
  const csv = await exportSuperAdminSalesReportCsv(
    readRequestMarket(req),
    query,
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="superadmin-sales-report.csv"`,
  );
  return res.status(200).send(csv);
}
