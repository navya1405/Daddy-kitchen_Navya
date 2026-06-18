import type { MarketRuntimeConfig } from "@repo/config";

import type { PaymentGateway } from "./gateway.types.js";
import { RazorpayAdapter } from "./razorpay.adapter.js";
import { StripeAdapter } from "./stripe.adapter.js";

export function resolvePaymentGateway(
  market: Pick<MarketRuntimeConfig, "paymentProvider">,
): PaymentGateway {
  switch (market.paymentProvider) {
    case "stripe":
      return new StripeAdapter();
    case "razorpay":
      return new RazorpayAdapter();
  }
}
