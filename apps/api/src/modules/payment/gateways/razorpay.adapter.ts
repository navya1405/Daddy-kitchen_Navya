import type {
  GatewayCreateIntentInput,
  GatewayCreateIntentResult,
  GatewayRefundInput,
  PaymentGateway,
} from "./gateway.types.js";

export class RazorpayAdapter implements PaymentGateway {
  readonly provider = "razorpay" as const;

  async createIntent(
    _input: GatewayCreateIntentInput,
  ): Promise<GatewayCreateIntentResult> {
    throw new Error("razorpay: not implemented");
  }

  verifyWebhook(): never {
    throw new Error("razorpay: not implemented");
  }

  async refund(_input: GatewayRefundInput): Promise<never> {
    throw new Error("razorpay: not implemented");
  }
}
