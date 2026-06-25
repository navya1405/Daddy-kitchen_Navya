import type { MarketRuntimeConfig } from "@repo/config";

import { logger } from "@/lib/logger.js";

import { processPendingRefunds } from "./refunds.service.js";

const REFUND_PROCESSING_INTERVAL_MS = 5 * 60 * 1000;

let refundProcessingRunning = false;

export function startRefundProcessingJob(market: MarketRuntimeConfig) {
  const run = async () => {
    if (refundProcessingRunning) {
      logger.warn(
        { event: "refund.processor_skipped_overlap" },
        "refund.processor_skipped_overlap",
      );
      return;
    }

    refundProcessingRunning = true;

    try {
      const result = await processPendingRefunds({ market });

      if (result.checked > 0 || result.errors > 0) {
        logger.info(
          { event: "refund.processor_batch_completed", ...result },
          "refund.processor_batch_completed",
        );
      }
    } catch (error) {
      logger.error(
        { event: "refund.processor_batch_failed", err: error },
        "refund.processor_batch_failed",
      );
    } finally {
      refundProcessingRunning = false;
    }
  };

  const timer = setInterval(() => {
    void run();
  }, REFUND_PROCESSING_INTERVAL_MS);

  timer.unref();
}
