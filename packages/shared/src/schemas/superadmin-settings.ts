import { z } from "zod";

/**
 * Super Admin Global Settings (SA-07) — read-only platform facts.
 *
 * The Super Admin portal is COUNTRY-SCOPED: each market (UK, IN) runs as a fully
 * separate stack with its own database, so a running instance only ever reflects
 * one country's configuration — the market resolved from the request context.
 *
 * This surface is intentionally READ-ONLY. The settings the SRS once listed as
 * editable here are owned by their real, enforced homes instead: tax lives in the
 * Pricing Rules engine, the payment gateway is resolved from runtime/env config,
 * etc. Exposing duplicate editable copies would create a second, unenforced
 * source of truth, so this contract only echoes back the country's currency, tax
 * mode, and payment provider for display.
 */

export const SuperAdminPlatformConfigDtoSchema = z.object({
  market: z.enum(["UK", "IN"]),
  currencyCode: z.string(),
  taxMode: z.string(),
  paymentProvider: z.string(),
});

export type SuperAdminPlatformConfigDto = z.infer<
  typeof SuperAdminPlatformConfigDtoSchema
>;
