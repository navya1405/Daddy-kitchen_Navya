import type { AccountRefundListDto, OrderRefundLineDto } from "@repo/shared";
import { ArrowRight, Clock3, ReceiptText, RefreshCcw } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type AccountRefundsListProps = {
  refunds: AccountRefundListDto["refunds"];
  locale: string;
};

const statusStyles: Record<OrderRefundLineDto["status"], string> = {
  pending: "bg-amber-100 text-amber-800",
  initiated: "bg-primary-100 text-primary-800",
  completed: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
};

const statusLabels: Record<OrderRefundLineDto["status"], string> = {
  pending: "Queued",
  initiated: "Initiated",
  completed: "Refunded",
  failed: "Needs support",
};

const methodLabels: Record<OrderRefundLineDto["method"], string> = {
  card: "Card",
  gift_card: "Gift card",
  manual: "Manual",
  unknown: "Payment method",
};

function formatDate(value: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function shortOrderNumber(publicId: string) {
  return publicId.slice(-6).toUpperCase();
}

export function AccountRefundsList({
  refunds,
  locale,
}: AccountRefundsListProps) {
  if (refunds.length === 0) {
    return (
      <Card className="border-dashed border-primary-100 bg-primary-50/40 shadow-none">
        <CardContent className="flex flex-col items-center gap-3 px-6 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-card text-primary shadow-sm">
            <ReceiptText className="size-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-foreground">
              No refunds yet
            </h2>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              If an eligible order is cancelled, refund progress will appear here.
            </p>
          </div>
          <Button asChild variant="outline" className="rounded-xl">
            <Link href="/orders">View orders</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {refunds.map((refund) => (
        <Card key={refund.id} className="overflow-hidden border-primary-100 shadow-sm">
          <CardContent className="p-0">
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-primary">
                  <RefreshCcw className="size-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-foreground">
                      {formatMoney(
                        refund.amountMinor,
                        refund.currencyCode,
                        locale,
                      )}
                    </h2>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide",
                        statusStyles[refund.status],
                      )}
                    >
                      {statusLabels[refund.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {methodLabels[refund.method]} refund for order #
                    {shortOrderNumber(refund.orderPublicId)}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock3 className="size-3.5" />
                    Requested {formatDate(refund.createdAt, locale)}
                  </p>
                  {refund.processedAt ? (
                    <p className="mt-1 text-xs text-green-700">
                      Completed {formatDate(refund.processedAt, locale)}
                    </p>
                  ) : null}
                  {refund.failureMessage ? (
                    <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
                      {refund.failureMessage}
                    </p>
                  ) : null}
                </div>
              </div>
              <Button asChild variant="outline" className="rounded-xl sm:shrink-0">
                <Link href={`/orders/${refund.orderPublicId}`}>
                  Order details
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
