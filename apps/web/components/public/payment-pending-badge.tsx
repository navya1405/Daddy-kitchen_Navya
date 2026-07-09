"use client";

import { useState } from "react";
import { Clock, Info, X } from "lucide-react";

import { cn } from "@/lib/utils";

type PaymentPendingBadgeProps = {
  /** Payment gateway the customer paid through, for accurate copy. */
  provider?: "stripe" | "razorpay";
  className?: string;
};

/**
 * Pulsating "Payment pending" badge with an info toggle.
 *
 * "Payment pending" here means the customer already paid through the gateway
 * but we haven't received confirmation yet. Our reconciliation job runs every
 * few minutes, so the info popover reassures them not to pay again.
 */
export function PaymentPendingBadge({
  provider,
  className,
}: PaymentPendingBadgeProps) {
  const [open, setOpen] = useState(false);
  const providerLabel = provider === "razorpay" ? "Razorpay" : "Stripe";

  return (
    <div className={cn("relative w-fit max-w-full", className)}>
      <div className="inline-flex w-fit max-w-full items-center gap-2 rounded-full border border-amber-400/70 bg-amber-100 px-3.5 py-2 text-sm font-bold text-amber-950 shadow-sm">
        <Clock className="size-4 shrink-0 animate-pulse" aria-hidden />
        <span className="animate-pulse">Payment pending</span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="What does payment pending mean?"
          aria-expanded={open}
          className="ml-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-200/80 text-amber-900 transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <Info className="size-3.5" aria-hidden />
        </button>
      </div>

      {open ? (
        <div
          role="tooltip"
          className="absolute left-0 top-full z-20 mt-2 w-72 max-w-[calc(100vw-3rem)] rounded-2xl border border-amber-200 bg-white p-3.5 text-xs leading-relaxed shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-amber-950">
              We&rsquo;re confirming your payment
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="-mr-1 -mt-1 shrink-0 rounded-full p-1 text-amber-700 transition-colors hover:bg-amber-100"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
          <p className="mt-1.5 text-amber-900/90">
            You&rsquo;ve paid through {providerLabel}, but we haven&rsquo;t
            received the final confirmation yet. Our system checks for updates
            every few minutes, so this usually clears within 5&ndash;10 minutes
            &mdash; no need to pay again. Your kitchen starts preparing as soon
            as it&rsquo;s confirmed.
          </p>
        </div>
      ) : null}
    </div>
  );
}
