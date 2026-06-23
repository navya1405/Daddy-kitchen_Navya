import type {
  Market,
  NormalizedWebhookEvent,
  PaymentProvider,
  PaymentRefundDto,
  PaymentType,
} from "@repo/shared";

export type GatewayCreateIntentInput = {
  // Order-bound payments carry both; a gift-card purchase is decoupled from any
  // order, so it only supplies `paymentId` (the GiftCardPurchase id) and omits
  // `orderId` / `paymentType`.
  orderId?: string;
  paymentId: string;
  paymentType?: PaymentType;
  amountMinor: number;
  currencyCode: string;
  market: Market;
  idempotencyKey?: string;
  metadata?: Record<string, string>;
};

export type GatewayCreateIntentResult = {
  providerRef: string;
  clientSecret?: string;
  redirectUrl?: string;
};

export type GatewayPaymentStatusInput = {
  providerRef: string;
};

export type GatewayRefundInput = {
  paymentId: string;
  providerRef: string;
  amountMinor: number;
  currencyCode: string;
  reason?: string;
  idempotencyKey?: string;
  metadata?: Record<string, string>;
};

export type PaymentGateway = {
  readonly provider: PaymentProvider;
  createIntent(
    input: GatewayCreateIntentInput,
  ): Promise<GatewayCreateIntentResult>;
  getPaymentStatus?(
    input: GatewayPaymentStatusInput,
  ): Promise<NormalizedWebhookEvent>;
  verifyWebhook(rawBody: Buffer, signature: string): NormalizedWebhookEvent;
  refund(input: GatewayRefundInput): Promise<PaymentRefundDto>;
};
