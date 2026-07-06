"use client";

import Link from "next/link";
import { toast } from "sonner";
import type { Market } from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminRefundDetail,
  useRetryAdminRefund,
} from "@/hooks/admin/refunds/use-refunds";
import { getErrorMessage } from "@/lib/error";
import { formatMoney } from "@/lib/money";

type RefundDetailSheetProps = {
  market: Market;
  refundId: string | null;
  onOpenChange: (open: boolean) => void;
};

export function RefundDetailSheet({
  market,
  refundId,
  onOpenChange,
}: RefundDetailSheetProps) {
  const locale = marketDefaults[market].locale;
  const detailQuery = useAdminRefundDetail(market, refundId);
  const retryMutation = useRetryAdminRefund(market);
  const refund = detailQuery.data;

  async function handleRetry() {
    if (!refund) return;
    try {
      await retryMutation.mutateAsync(refund.id);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't retry the refund."));
    }
  }

  return (
    <Sheet open={Boolean(refundId)} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>
            {refund ? `Refund ${refund.orderDisplayReference}` : "Refund detail"}
          </SheetTitle>
          <SheetDescription>
            {refund
              ? `${formatMoney(refund.amountMinor, refund.currencyCode, locale)} · ${refund.method.replace("_", " ")}`
              : "Loading refund details…"}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 px-4 pb-8">
          {detailQuery.isPending ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : detailQuery.isError || !refund ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
              Couldn&apos;t load this refund. Please try again.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={refund.status} />
                {refund.retryable ? (
                  <Button
                    size="sm"
                    onClick={handleRetry}
                    disabled={retryMutation.isPending}
                  >
                    {retryMutation.isPending ? "Queueing…" : "Retry refund"}
                  </Button>
                ) : null}
              </div>

              {retryMutation.error instanceof Error ? (
                <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                  {retryMutation.error.message}
                </div>
              ) : null}

              <Section title="Order">
                <Row label="Order" value={refund.orderDisplayReference} />
                <Row label="Customer" value={refund.customerName} />
                <Row label="Email" value={refund.customerEmail ?? "—"} />
                <Row label="Outlet" value={refund.outlet.name} />
                <div className="pt-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href="/admin/orders">Open orders</Link>
                  </Button>
                </div>
              </Section>

              <Section title="Refund">
                <Row
                  label="Amount"
                  value={formatMoney(refund.amountMinor, refund.currencyCode, locale)}
                  emphasize
                />
                <Row label="Method" value={refund.method.replace("_", " ")} />
                <Row label="Gateway" value={refund.gateway} />
                <Row label="Reason" value={refund.reason ?? "—"} />
                <Row label="Created" value={new Date(refund.createdAt).toLocaleString(locale)} />
                <Row
                  label="Processed"
                  value={refund.processedAt ? new Date(refund.processedAt).toLocaleString(locale) : "—"}
                />
              </Section>

              <Section title="Gateway and attempts">
                <Row label="Refund ID" value={refund.id} />
                <Row label="Payment ID" value={refund.paymentId} />
                <Row label="Gateway refund" value={refund.gatewayReference ?? "—"} />
                <Row label="Payment reference" value={refund.paymentGatewayReference ?? "—"} />
                <Row label="Idempotency key" value={refund.idempotencyKey ?? "—"} />
                <Separator className="my-2" />
                <Row label="Attempts" value={String(refund.attemptCount)} />
                <Row
                  label="Last attempt"
                  value={refund.lastAttemptAt ? new Date(refund.lastAttemptAt).toLocaleString(locale) : "—"}
                />
                <Row
                  label="Next attempt"
                  value={refund.nextAttemptAt ? new Date(refund.nextAttemptAt).toLocaleString(locale) : "—"}
                />
                {refund.failureCode || refund.failureMessage ? (
                  <div className="mt-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                    <p className="font-medium">{refund.failureCode ?? "Failure"}</p>
                    <p>{refund.failureMessage ?? "No failure message recorded."}</p>
                  </div>
                ) : null}
              </Section>

              <Section title="Audit events">
                {refund.auditEvents.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No audit events recorded.</p>
                ) : (
                  <ul className="space-y-2">
                    {refund.auditEvents.map((event) => (
                      <li key={event.id} className="text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-foreground">{event.action}</span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(event.createdAt).toLocaleString(locale)}
                          </span>
                        </div>
                        {event.requestId ? (
                          <p className="text-xs text-muted-foreground">Request {event.requestId}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      <div className="rounded-lg border border-border bg-card p-3">{children}</div>
    </section>
  );
}

function Row({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-0.5 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className={emphasize ? "break-all text-right font-semibold text-foreground" : "break-all text-right text-foreground"}>
        {value}
      </span>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const variant = status === "failed" ? "destructive" : status === "completed" ? "secondary" : "default";
  return <Badge variant={variant}>{status}</Badge>;
}
