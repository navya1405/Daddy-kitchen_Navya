import type {
  AdminCreatePricingRuleInput,
  AdminPricingRuleIdParams,
  AdminUpdatePricingRuleInput,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireValidatedBody,
  requireValidatedParams,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";

import {
  createPricingRule,
  deactivatePricingRule,
  listPricingRules,
  updatePricingRule,
} from "@/modules/superadmin/pricing/pricing.service.js";

export async function listPricingRulesController(req: Request, res: Response) {
  return sendSuccess(res, await listPricingRules(readRequestMarket(req)));
}

export async function createPricingRuleController(req: Request, res: Response) {
  const body = requireValidatedBody<AdminCreatePricingRuleInput>(req);

  return sendSuccess(
    res,
    await createPricingRule(readRequestMarket(req), body),
    {
      statusCode: 201,
    },
  );
}

export async function updatePricingRuleController(req: Request, res: Response) {
  const { id } = requireValidatedParams<AdminPricingRuleIdParams>(req);
  const body = requireValidatedBody<AdminUpdatePricingRuleInput>(req);

  return sendSuccess(res, await updatePricingRule(id, body));
}

export async function deactivatePricingRuleController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminPricingRuleIdParams>(req);

  return sendSuccess(res, await deactivatePricingRule(id));
}
