"use client";

import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/money";

import type { KdsCollectBalanceMethod } from "@repo/shared";

import {
  useCollectKdsOrderBalance,
  useHandoverKdsOrder,
} from "@/hooks/kds/use-kds-counter-actions";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  displayRef: string;
  customerName: string;
  slotLine: string;
  balanceMinor: number;
  currencyCode: string;
  /** When true, performs handover after successful balance collection. */
  handoverAfter?: boolean;
};

const METHODS: { key: KdsCollectBalanceMethod; label: string }[] = [
  { key: "card", label: "Card" },
  { key: "cash", label: "Cash" },
  { key: "upi", label: "UPI" },
  { key: "pay_at_pickup", label: "Pay at pickup" },
];

export function KdsCollectBalanceDialog({
  open,
  onOpenChange,
  orderId,
  displayRef,
  customerName,
  slotLine,
  balanceMinor,
  currencyCode,
  handoverAfter = true,
}: Props) {
  const [method, setMethod] = useState<KdsCollectBalanceMethod>("card");
  const [error, setError] = useState<string | null>(null);
  const collect = useCollectKdsOrderBalance();
  const handover = useHandoverKdsOrder();

  useEffect(() => {
    if (!open) {
      setError(null);
    }
  }, [open]);

  const ref = displayRef.startsWith("#") ? displayRef : `#${displayRef}`;
  const pending = collect.isPending || handover.isPending;
  const amountLabel = formatMoney(balanceMinor, currencyCode, "en-GB");

  function submit() {
    setError(null);
    collect.mutate(
      { orderId, body: { amountMinor: balanceMinor, method } },
      {
        onSuccess: () => {
          if (!handoverAfter) {
            onOpenChange(false);
            return;
          }
          handover.mutate(
            { orderId, body: {} },
            {
              onSuccess: () => onOpenChange(false),
              onError: (err) =>
                setError(
                  err instanceof Error ? err.message : "Handover failed.",
                ),
            },
          );
        },
        onError: (err) =>
          setError(
            err instanceof Error ? err.message : "Could not collect balance.",
          ),
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 overflow-hidden rounded-3xl border-[#E8DFD0] bg-white p-0 sm:max-w-md">
        <DialogHeader className="space-y-1 border-b border-[#EDE4D8] px-6 py-5 text-left">
          <DialogTitle className="text-lg font-extrabold tracking-tight">
            {ref}{" "}
            <span className="block text-base font-bold text-muted-foreground sm:inline sm:ml-1">
              Collect balance
            </span>
          </DialogTitle>
          <DialogDescription className="text-sm font-medium text-foreground">
            {customerName} · {slotLine}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 px-6 py-5">
          <div className="rounded-2xl bg-orange-50/90 px-4 py-4 ring-1 ring-orange-100">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-orange-950">
                Amount due
              </p>
            </div>
            <p className="mt-2 text-3xl font-black tabular-nums tracking-tight text-orange-950">
              {amountLabel}
            </p>
          </div>

          <div>
            <p className="text-sm font-bold text-foreground">Payment method</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {METHODS.map((m) => {
                const active = method === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    className={cn(
                      "h-11 rounded-xl border text-sm font-bold transition-colors",
                      active
                        ? "border-sky-400 bg-sky-50 text-sky-950"
                        : "border-[#E0D7C8] bg-white text-foreground hover:bg-muted/40",
                    )}
                    onClick={() => setMethod(m.key)}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {error ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
              {error}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-[#EDE4D8] bg-muted/20 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full rounded-xl font-semibold"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="h-11 w-full rounded-xl bg-sky-500 px-3 text-sm font-bold text-white hover:bg-sky-600"
            disabled={pending}
            onClick={submit}
            aria-label={
              pending
                ? "Processing payment"
                : handoverAfter
                  ? `Charge ${amountLabel} and hand over`
                  : `Charge ${amountLabel}`
            }
          >
            {pending
              ? "Processing…"
              : handoverAfter
                ? "Charge & hand over"
                : `Charge ${amountLabel}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
