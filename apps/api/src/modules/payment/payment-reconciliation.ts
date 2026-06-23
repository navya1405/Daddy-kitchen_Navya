import type { MarketRuntimeConfig } from "@repo/config";

import { logger } from "@/lib/logger.js";
import { reconcilePendingGiftCardPurchases } from "@/modules/gift-cards/gift-cards.service.js";

import { reconcilePendingPayments } from "./payment.service.js";

const PAYMENT_RECONCILIATION_INTERVAL_MS = 5 * 60 * 1000;

let reconciliationRunning = false;

export function startPaymentReconciliationJob(market: MarketRuntimeConfig) {
  const run = async () => {
    if (reconciliationRunning) {
      logger.warn(
        { event: "payment.reconciliation_skipped_overlap" },
        "payment.reconciliation_skipped_overlap",
      );
      return;
    }

    reconciliationRunning = true;

    try {
      const result = await reconcilePendingPayments({ market });

      if (result.checked > 0 || result.errors > 0) {
        logger.info(
          { event: "payment.reconciliation_completed", ...result },
          "payment.reconciliation_completed",
        );
      }

      const giftCardResult = await reconcilePendingGiftCardPurchases({ market });

      if (giftCardResult.checked > 0 || giftCardResult.errors > 0) {
        logger.info(
          {
            event: "gift_card_purchase.reconciliation_completed",
            ...giftCardResult,
          },
          "gift_card_purchase.reconciliation_completed",
        );
      }
    } catch (error) {
      logger.error(
        { event: "payment.reconciliation_failed", err: error },
        "payment.reconciliation_failed",
      );
    } finally {
      reconciliationRunning = false;
    }
  };

  const timer = setInterval(() => {
    void run();
  }, PAYMENT_RECONCILIATION_INTERVAL_MS);

  timer.unref();
}
