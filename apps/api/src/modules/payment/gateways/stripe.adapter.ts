import { AppError } from "@/errors/app-error.js";
import { ExternalServiceError } from "@/errors/external-service-error.js";
import { readEnv } from "@repo/config";
import type {
  Market,
  NormalizedWebhookEvent,
  RefundStatus,
} from "@repo/shared";
import Stripe from "stripe";

import type {
  GatewayCreateIntentInput,
  GatewayCreateIntentResult,
  GatewayRefundInput,
  PaymentGateway,
} from "./gateway.types.js";

function requireStripeSecretKey(): string {
  const { STRIPE_SECRET_KEY } = readEnv();

  if (!STRIPE_SECRET_KEY) {
    throw new ExternalServiceError(
      "Stripe secret key is not configured.",
      undefined,
      "PAYMENT_GATEWAY_NOT_CONFIGURED",
    );
  }

  return STRIPE_SECRET_KEY;
}

function requireStripeWebhookSecret(): string {
  const { STRIPE_WEBHOOK_SECRET } = readEnv();

  if (!STRIPE_WEBHOOK_SECRET) {
    throw new ExternalServiceError(
      "Stripe webhook secret is not configured.",
      undefined,
      "PAYMENT_WEBHOOK_NOT_CONFIGURED",
    );
  }

  return STRIPE_WEBHOOK_SECRET;
}

function optionalIdempotencyOptions(
  idempotencyKey?: string,
): Stripe.RequestOptions | undefined {
  return idempotencyKey ? { idempotencyKey } : undefined;
}

function getObjectId(
  value: string | { id: string } | null,
): string | undefined {
  if (!value) {
    return undefined;
  }

  return typeof value === "string" ? value : value.id;
}

function normalizeMarket(
  value: Stripe.Metadata[string] | undefined,
): Market | undefined {
  return value === "UK" || value === "IN" ? value : undefined;
}

function eventDate(event: Stripe.Event): string {
  return new Date(event.created * 1000).toISOString();
}

// Verbatim instrument type as Stripe reports it (e.g. "card", "klarna").
// Prefer the type Stripe attached to the settled charge; fall back to the
// intent's enabled method types. No mapping — we surface Stripe's own string.
function stripeInstrument(
  paymentIntent: Stripe.PaymentIntent,
): string | undefined {
  const charge =
    typeof paymentIntent.latest_charge === "object"
      ? paymentIntent.latest_charge
      : null;

  return (
    charge?.payment_method_details?.type ??
    paymentIntent.payment_method_types?.[0]
  );
}

function ignoredStripeEvent(event: Stripe.Event): NormalizedWebhookEvent {
  // We only act on a subset of Stripe events. Every other event the endpoint
  // is subscribed to (payment_intent.created, charge.succeeded, …) must still
  // be acknowledged with a 2xx so Stripe does not retry it indefinitely.
  return {
    id: event.id,
    provider: "stripe",
    kind: "ignored",
    providerRef: event.id,
    occurredAt: eventDate(event),
  };
}

export class StripeAdapter implements PaymentGateway {
  readonly provider = "stripe" as const;

  private readonly stripe: Stripe;

  constructor(stripe: Stripe = new Stripe(requireStripeSecretKey())) {
    this.stripe = stripe;
  }

  async createIntent(
    input: GatewayCreateIntentInput,
  ): Promise<GatewayCreateIntentResult> {
    const paymentIntent = await this.stripe.paymentIntents.create(
      {
        amount: input.amountMinor,
        currency: input.currencyCode.toLowerCase(),
        metadata: {
          ...input.metadata,
          ...(input.orderId ? { orderId: input.orderId } : {}),
          paymentId: input.paymentId,
          ...(input.paymentType ? { paymentType: input.paymentType } : {}),
          market: input.market,
        },
      },
      optionalIdempotencyOptions(input.idempotencyKey),
    );

    return {
      providerRef: paymentIntent.id,
      clientSecret: paymentIntent.client_secret ?? undefined,
    };
  }

  async getPaymentStatus(input: {
    providerRef: string;
  }): Promise<NormalizedWebhookEvent> {
    const paymentIntent = await this.stripe.paymentIntents.retrieve(
      input.providerRef,
      { expand: ["latest_charge"] },
    );

    switch (paymentIntent.status) {
      case "succeeded":
        return {
          id: `stripe_reconcile:${paymentIntent.id}:${paymentIntent.status}`,
          provider: this.provider,
          kind: "succeeded",
          orderId: paymentIntent.metadata.orderId,
          paymentId: paymentIntent.metadata.paymentId,
          providerRef: paymentIntent.id,
          amountMinor: paymentIntent.amount_received,
          currencyCode: paymentIntent.currency.toUpperCase(),
          market: normalizeMarket(paymentIntent.metadata.market),
          instrument: stripeInstrument(paymentIntent),
          occurredAt: new Date().toISOString(),
        };
      case "requires_payment_method":
      case "canceled":
        return {
          id: `stripe_reconcile:${paymentIntent.id}:${paymentIntent.status}`,
          provider: this.provider,
          kind: "failed",
          orderId: paymentIntent.metadata.orderId,
          paymentId: paymentIntent.metadata.paymentId,
          providerRef: paymentIntent.id,
          amountMinor: paymentIntent.amount,
          currencyCode: paymentIntent.currency.toUpperCase(),
          market: normalizeMarket(paymentIntent.metadata.market),
          failureCode: paymentIntent.status,
          failureMessage:
            paymentIntent.last_payment_error?.message ??
            `Stripe PaymentIntent is ${paymentIntent.status}.`,
          occurredAt: new Date().toISOString(),
        };
      default:
        return {
          id: `stripe_reconcile:${paymentIntent.id}:${paymentIntent.status}`,
          provider: this.provider,
          kind: "ignored",
          orderId: paymentIntent.metadata.orderId,
          paymentId: paymentIntent.metadata.paymentId,
          providerRef: paymentIntent.id,
          market: normalizeMarket(paymentIntent.metadata.market),
          occurredAt: new Date().toISOString(),
        };
    }
  }

  verifyWebhook(rawBody: Buffer, signature: string): NormalizedWebhookEvent {
    if (!Buffer.isBuffer(rawBody) || rawBody.length === 0) {
      throw new AppError(
        "Stripe webhook verification requires a raw request body.",
        "PAYMENT_WEBHOOK_RAW_BODY_REQUIRED",
        400,
      );
    }

    if (!signature) {
      throw new AppError(
        "Stripe webhook signature is required.",
        "PAYMENT_WEBHOOK_SIGNATURE_REQUIRED",
        400,
      );
    }

    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        requireStripeWebhookSecret(),
      );
    } catch (error) {
      throw new AppError(
        "Stripe webhook signature verification failed.",
        "PAYMENT_WEBHOOK_SIGNATURE_INVALID",
        400,
        error instanceof Error ? [{ message: error.message }] : undefined,
      );
    }

    return this.normalizeWebhookEvent(event);
  }

  async refund(input: GatewayRefundInput): Promise<{
    providerRef: string;
    status: RefundStatus;
  }> {
    const refund = await this.stripe.refunds.create(
      {
        payment_intent: input.providerRef,
        amount: input.amountMinor,
        metadata: {
          ...input.metadata,
          paymentId: input.paymentId,
        },
        reason: "requested_by_customer",
      },
      optionalIdempotencyOptions(input.idempotencyKey),
    );

    return {
      providerRef: refund.id,
      status: this.normalizeRefundStatus(refund.status),
    };
  }

  private normalizeWebhookEvent(event: Stripe.Event): NormalizedWebhookEvent {
    switch (event.type) {
      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object;

        return {
          id: event.id,
          provider: this.provider,
          kind: "succeeded",
          orderId: paymentIntent.metadata.orderId,
          paymentId: paymentIntent.metadata.paymentId,
          providerRef: paymentIntent.id,
          amountMinor: paymentIntent.amount_received,
          currencyCode: paymentIntent.currency.toUpperCase(),
          market: normalizeMarket(paymentIntent.metadata.market),
          instrument: stripeInstrument(paymentIntent),
          occurredAt: eventDate(event),
        };
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object;

        return {
          id: event.id,
          provider: this.provider,
          kind: "failed",
          orderId: paymentIntent.metadata.orderId,
          paymentId: paymentIntent.metadata.paymentId,
          providerRef: paymentIntent.id,
          amountMinor: paymentIntent.amount,
          currencyCode: paymentIntent.currency.toUpperCase(),
          market: normalizeMarket(paymentIntent.metadata.market),
          failureCode: paymentIntent.last_payment_error?.code,
          failureMessage: paymentIntent.last_payment_error?.message,
          occurredAt: eventDate(event),
        };
      }

      case "refund.created":
      case "refund.updated":
      case "refund.failed": {
        const refund = event.data.object;
        const paymentIntentId = getObjectId(refund.payment_intent);

        return {
          id: event.id,
          provider: this.provider,
          kind: "refunded",
          paymentId: refund.metadata?.paymentId,
          refundId: refund.metadata?.refundId,
          providerRef: paymentIntentId ?? refund.id,
          paymentProviderRef: paymentIntentId,
          refundProviderRef: refund.id,
          refundStatus: this.normalizeRefundStatus(refund.status),
          amountMinor: refund.amount,
          currencyCode: refund.currency.toUpperCase(),
          failureCode: refund.failure_reason ?? undefined,
          occurredAt: eventDate(event),
        };
      }

      case "charge.refunded": {
        const charge = event.data.object;
        const paymentIntentId = getObjectId(charge.payment_intent);

        if (!paymentIntentId) {
          return ignoredStripeEvent(event);
        }

        return {
          id: event.id,
          provider: this.provider,
          kind: "refunded",
          providerRef: paymentIntentId,
          amountMinor: charge.amount_refunded,
          currencyCode: charge.currency.toUpperCase(),
          occurredAt: eventDate(event),
        };
      }

      default:
        return ignoredStripeEvent(event);
    }
  }

  private normalizeRefundStatus(status: Stripe.Refund["status"]): RefundStatus {
    switch (status) {
      case "succeeded":
        return "completed";
      case "failed":
      case "canceled":
        return "failed";
      case "pending":
      case "requires_action":
        return "initiated";
      default:
        return "pending";
    }
  }
}
