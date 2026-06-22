import { type Market } from "@repo/db";
import {
  marketDefaults,
  type SuperAdminPlatformConfigDto,
} from "@repo/shared";

// Global Settings (SA-07) is COUNTRY-SCOPED and READ-ONLY: each market is a
// separate stack with its own database, so this reflects exactly one country.
// The currency, tax mode, and payment provider are facts derived from
// `marketDefaults` — the editable settings the SRS once placed here live in
// their real, enforced homes (tax in the Pricing Rules engine, the gateway in
// runtime/env config), so there is nothing to mutate from this screen.
export async function getSuperAdminPlatformConfig(
  market: Market,
): Promise<SuperAdminPlatformConfigDto> {
  const defaults = marketDefaults[market];
  return {
    market,
    currencyCode: defaults.currency,
    taxMode: defaults.taxMode,
    paymentProvider: defaults.paymentProvider,
  };
}
