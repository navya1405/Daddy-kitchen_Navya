import type {
  AdminOrderAssignDeliveryRequest,
  AdminOrderCancelRequest,
  AdminOrderExportQuery,
  AdminOrderIdParams,
  AdminOrderListQuery,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
  requireValidatedQuery,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  assignAdminOrderDelivery,
  cancelAdminOrder,
  exportAdminOrdersCsv,
  getAdminOrderDetail,
  getAdminOrderRefundPreview,
  listAdminOrderDeliveryPartners,
  listAdminOrders,
} from "@/modules/admin/orders/orders.service.js";

export async function listAdminOrdersController(req: Request, res: Response) {
  const query = requireValidatedQuery<AdminOrderListQuery>(req);

  return sendSuccess(
    res,
    await listAdminOrders(
      requireAuthorization(req),
      readRequestMarket(req),
      query,
    ),
  );
}

export async function listAdminOrderDeliveryPartnersController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await listAdminOrderDeliveryPartners(
      requireAuthorization(req),
      readRequestMarket(req),
    ),
  );
}

export async function exportAdminOrdersController(req: Request, res: Response) {
  const query = requireValidatedQuery<AdminOrderExportQuery>(req);
  const csv = await exportAdminOrdersCsv(
    requireAuthorization(req),
    readRequestMarket(req),
    query,
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="orders-export.csv"',
  );
  return res.status(200).send(csv);
}

export async function getAdminOrderController(req: Request, res: Response) {
  const { id } = requireValidatedParams<AdminOrderIdParams>(req);

  return sendSuccess(
    res,
    await getAdminOrderDetail(
      requireAuthorization(req),
      readRequestMarket(req),
      id,
    ),
  );
}

export async function getAdminOrderRefundPreviewController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminOrderIdParams>(req);

  return sendSuccess(
    res,
    await getAdminOrderRefundPreview(
      requireAuthorization(req),
      readRequestMarket(req),
      id,
    ),
  );
}

export async function cancelAdminOrderController(req: Request, res: Response) {
  const { id } = requireValidatedParams<AdminOrderIdParams>(req);
  const body = requireValidatedBody<AdminOrderCancelRequest>(req);

  return sendSuccess(
    res,
    await cancelAdminOrder({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      orderId: id,
      body,
      requestId: req.context.requestId,
    }),
  );
}

export async function assignAdminOrderDeliveryController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminOrderIdParams>(req);
  const body = requireValidatedBody<AdminOrderAssignDeliveryRequest>(req);

  return sendSuccess(
    res,
    await assignAdminOrderDelivery({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      orderId: id,
      body,
      requestId: req.context.requestId,
    }),
  );
}
