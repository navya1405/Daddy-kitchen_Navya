"use client";

import { useEffect, useState } from "react";

import type { AdminOrderDetailDto, Market } from "@repo/shared";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
import { useCancelAdminOrder } from "@/hooks/admin/orders/use-orders";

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
  const [localError, setLocalError] = useState<string | null>(null);
  const cancelMutation = useCancelAdminOrder(market);

  useEffect(() => {
    if (open) {
      setReason("");
      setNotes("");
      setLocalError(null);
    }
  }, [open]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocalError(null);

    if (!order) return;
    if (!reason.trim()) {
      setLocalError("A cancellation reason is required.");
      return;
    }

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
    } catch {
      // Surfaced below via the mutation error.
    }
  }

  const submitError =
    localError ??
    (cancelMutation.error instanceof Error
      ? cancelMutation.error.message
      : null);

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

          <div className="space-y-2">
            <Label htmlFor="cancel-reason">Reason</Label>
            <Textarea
              id="cancel-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={2}
              placeholder="Why is this order being cancelled?"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cancel-notes">Internal notes</Label>
            <Textarea
              id="cancel-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={2}
              placeholder="Optional notes for the audit trail"
            />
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
              disabled={cancelMutation.isPending}
            >
              {cancelMutation.isPending ? "Cancelling…" : "Cancel order"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
