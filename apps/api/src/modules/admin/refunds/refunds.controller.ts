import type {
  AdminRefundIdParams,
  AdminRefundListQuery,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireAuthorization,
  requireValidatedParams,
  requireValidatedQuery,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";

import {
  getAdminRefundDetail,
  listAdminRefunds,
  retryAdminRefund,
} from "./refunds.service.js";

export async function listAdminRefundsController(req: Request, res: Response) {
  const query = requireValidatedQuery<AdminRefundListQuery>(req);

  return sendSuccess(
    res,
    await listAdminRefunds({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      query,
    }),
  );
}

export async function getAdminRefundDetailController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminRefundIdParams>(req);

  return sendSuccess(
    res,
    await getAdminRefundDetail({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      refundId: id,
    }),
  );
}

export async function retryAdminRefundController(req: Request, res: Response) {
  const { id } = requireValidatedParams<AdminRefundIdParams>(req);

  return sendSuccess(
    res,
    await retryAdminRefund({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      refundId: id,
      requestId: req.context.requestId,
    }),
  );
}
