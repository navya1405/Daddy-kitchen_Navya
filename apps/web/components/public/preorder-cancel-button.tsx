"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { XCircle } from "lucide-react";
import type { PublicOrderPreOrderSummaryDto } from "@repo/shared";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatMoney } from "@/lib/money";
import { useRuntime } from "@/providers/runtime-provider";
import { cancelPublicPreorder } from "@/services/orders.service";

type PreorderCancelButtonProps = {
  publicId: string;
  currency: string;
  locale: string;
  preOrder: PublicOrderPreOrderSummaryDto;
};

function formatCutoff(value: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function refundCopy({
  preOrder,
  currency,
  locale,
}: {
  preOrder: PublicOrderPreOrderSummaryDto;
  currency: string;
  locale: string;
}) {
  const paidLabel = formatMoney(preOrder.depositPaidMinor, currency, locale);
  if (preOrder.depositPaidMinor <= 0) {
    return "No advance amount was paid, so there is nothing to refund.";
  }

  if (!preOrder.cancellationCutoffAt) {
    return `${paidLabel} paid in advance will be queued for refund after cancellation.`;
  }

  const cutoff = new Date(preOrder.cancellationCutoffAt);
  if (Date.now() >= cutoff.getTime()) {
    return `This preorder is inside the cancellation window. The ${paidLabel} advance amount is non-refundable.`;
  }

  return `${paidLabel} paid in advance will be queued for refund. Free cancellation is available until ${formatCutoff(
    preOrder.cancellationCutoffAt,
    locale,
  )}.`;
}

export function PreorderCancelButton({
  publicId,
  currency,
  locale,
  preOrder,
}: PreorderCancelButtonProps) {
  const router = useRouter();
  const runtime = useRuntime();
  const [open, setOpen] = useState(false);
  const refundMessage = useMemo(
    () => refundCopy({ preOrder, currency, locale }),
    [currency, locale, preOrder],
  );
  const cancelMutation = useMutation({
    mutationFn: () =>
      cancelPublicPreorder({
        market: runtime.market,
        publicId,
      }),
    onSuccess: () => {
      setOpen(false);
      router.refresh();
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        variant="destructive"
        className="h-10 rounded-2xl px-4"
        onClick={() => setOpen(true)}
      >
        <XCircle className="size-4" />
        Cancel preorder
      </Button>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cancel this preorder?</DialogTitle>
          <DialogDescription>
            This will cancel your preorder and notify the outlet.
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-2xl border border-border bg-muted/40 p-3 text-sm leading-6 text-foreground">
          {refundMessage}
        </div>
        {cancelMutation.error ? (
          <p className="text-sm font-medium text-destructive">
            {cancelMutation.error.message}
          </p>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={cancelMutation.isPending}
          >
            Keep preorder
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => cancelMutation.mutate()}
            disabled={cancelMutation.isPending}
          >
            {cancelMutation.isPending ? "Cancelling..." : "Cancel preorder"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
