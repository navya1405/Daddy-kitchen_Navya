"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import type { AdminOrderDetailDto, Market } from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { FieldError, fieldErrorInputClass } from "@/components/shared/field-error";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useAdminOrderRefundPreview,
  useCancelAdminOrder,
} from "@/hooks/admin/orders/use-orders";
import { getErrorMessage } from "@/lib/error";
import {
  FIELD_LIMITS,
  validateOptionalMax,
  validateTextField,
} from "@/lib/form-validation";
import { formatMoney } from "@/lib/money";

type OrderCancelDialogProps = {
  market: Market;
  order: AdminOrderDetailDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancelled?: () => void;
};

export function OrderCancelDialog({
  market,
  order,
  open,
  onOpenChange,
  onCancelled,
}: OrderCancelDialogProps) {
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [refundConfirmed, setRefundConfirmed] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    reason?: string;
    notes?: string;
    refundConfirmed?: string;
  }>({});
  const cancelMutation = useCancelAdminOrder(market);
  const previewQuery = useAdminOrderRefundPreview(market, order?.id ?? null, open);
  const locale = marketDefaults[market].locale;

  useEffect(() => {
    if (open) {
      setReason("");
      setNotes("");
      setRefundConfirmed(false);
      setFieldErrors({});
    }
  }, [open]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!order) return;

    const nextErrors: {
      reason?: string;
      notes?: string;
      refundConfirmed?: string;
    } = {
      reason: validateTextField(reason, {
        required: "A cancellation reason is required.",
        max: FIELD_LIMITS.cancelReason,
      }),
      notes: validateOptionalMax(notes, FIELD_LIMITS.cancelNotes),
    };
    if ((previewQuery.data?.refundableMinor ?? 0) > 0 && !refundConfirmed) {
      nextErrors.refundConfirmed =
        "Confirm the queued refund before cancelling this order.";
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      await cancelMutation.mutateAsync({
        id: order.id,
        data: {
          reason: reason.trim(),
          notes: notes.trim() ? notes.trim() : null,
        },
      });
      onOpenChange(false);
      onCancelled?.();
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't cancel the order."));
    }
  }

  const submitError = cancelMutation.error
    ? getErrorMessage(cancelMutation.error, "Couldn't cancel the order.")
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cancel order {order?.displayReference}</DialogTitle>
          <DialogDescription>
            Cancelling queues refunds for any completed payments. This can&apos;t
            be undone.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {submitError ? (
            <Alert variant="destructive">
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
            {previewQuery.isPending ? (
              <p className="text-muted-foreground">Loading refund preview…</p>
            ) : previewQuery.isError ? (
              <p className="text-destructive">
                Couldn&apos;t load refund preview. You can still cancel, but retry if
                you need to verify the split first.
              </p>
            ) : previewQuery.data ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <PreviewMetric
                    label="Paid"
                    value={formatMoney(
                      previewQuery.data.paidMinor,
                      previewQuery.data.currencyCode,
                      locale,
                    )}
                  />
                  <PreviewMetric
                    label="Refundable"
                    value={formatMoney(
                      previewQuery.data.refundableMinor,
                      previewQuery.data.currencyCode,
                      locale,
                    )}
                  />
                  <PreviewMetric
                    label="Already refunded"
                    value={formatMoney(
                      previewQuery.data.alreadyRefundedMinor,
                      previewQuery.data.currencyCode,
                      locale,
                    )}
                  />
                  <PreviewMetric
                    label="Non-refundable"
                    value={formatMoney(
                      previewQuery.data.nonRefundableMinor,
                      previewQuery.data.currencyCode,
                      locale,
                    )}
                  />
                </div>
                {previewQuery.data.lines.length > 0 ? (
                  <ul className="divide-y divide-border rounded-md border border-border bg-background">
                    {previewQuery.data.lines.map((line) => (
                      <li key={line.paymentId} className="flex items-center justify-between gap-3 p-2 text-xs">
                        <span className="capitalize text-muted-foreground">
                          {line.method.replace("_", " ")} · {line.gateway}
                        </span>
                        <span className="font-medium text-foreground">
                          {formatMoney(line.refundableMinor, line.currencyCode, locale)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No completed payments are currently refundable.
                  </p>
                )}
              </div>
            ) : null}
          </div>

          {(previewQuery.data?.refundableMinor ?? 0) > 0 ? (
            <div className="space-y-2">
              <label className="flex items-start gap-2 rounded-md border border-border p-3 text-sm">
                <Checkbox
                  checked={refundConfirmed}
                  onCheckedChange={(checked) => {
                    setRefundConfirmed(checked === true);
                    setFieldErrors((current) => ({
                      ...current,
                      refundConfirmed: undefined,
                    }));
                  }}
                />
                <span>
                  I understand this cancellation will queue refunds for eligible
                  completed payments. Gateway settlement may complete later.
                </span>
              </label>
              <FieldError message={fieldErrors.refundConfirmed} />
            </div>
          ) : null}

          <div className="space-y-2">
            <Label
              htmlFor="cancel-reason"
              className={fieldErrors.reason ? "text-destructive" : undefined}
            >
              Reason
            </Label>
            <Textarea
              id="cancel-reason"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setFieldErrors((current) => ({ ...current, reason: undefined }));
              }}
              rows={2}
              placeholder="Why is this order being cancelled?"
              maxLength={FIELD_LIMITS.cancelReason}
              aria-invalid={Boolean(fieldErrors.reason)}
              className={fieldErrorInputClass(Boolean(fieldErrors.reason))}
            />
            <FieldError message={fieldErrors.reason} />
          </div>
          <div className="space-y-2">
            <Label
              htmlFor="cancel-notes"
              className={fieldErrors.notes ? "text-destructive" : undefined}
            >
              Internal notes
            </Label>
            <Textarea
              id="cancel-notes"
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                setFieldErrors((current) => ({ ...current, notes: undefined }));
              }}
              rows={2}
              placeholder="Optional notes for the audit trail"
              maxLength={FIELD_LIMITS.cancelNotes}
              aria-invalid={Boolean(fieldErrors.notes)}
              className={fieldErrorInputClass(Boolean(fieldErrors.notes))}
            />
            <FieldError message={fieldErrors.notes} />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Keep order
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={cancelMutation.isPending || previewQuery.isPending}
            >
              {cancelMutation.isPending ? "Cancelling…" : "Cancel order"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PreviewMetric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[0.6875rem] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="font-semibold text-foreground">{value}</p>
    </div>
  );
}
