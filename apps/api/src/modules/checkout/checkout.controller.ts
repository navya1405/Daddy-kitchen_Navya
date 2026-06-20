import type {
  PublicCheckoutQuoteDto,
  PublicCheckoutQuoteRequest,
} from "@repo/shared";
import type { Request, Response } from "express";

import { readRequestMarket, requireValidatedBody } from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";

import { quoteCheckout } from "./checkout.service.js";

export async function quoteCheckoutController(req: Request, res: Response) {
  const body = requireValidatedBody<PublicCheckoutQuoteRequest>(req);

  return sendSuccess<PublicCheckoutQuoteDto>(
    res,
    await quoteCheckout(readRequestMarket(req), body, {
      userId: req.authorization?.user.id ?? null,
    }),
  );
}
