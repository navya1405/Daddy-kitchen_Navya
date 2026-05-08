"use client";

import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  type CounterPaymentMethod,
  formatGbp,
} from "@/components/kds/kds-counter-mock-data";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  displayRef: string;
  customerName: string;
  slotLine: string;
  balanceMinor: number;
};

const METHODS: { key: CounterPaymentMethod; label: string }[] = [
  { key: "card", label: "Card" },
  { key: "cash", label: "Cash" },
  { key: "gift", label: "Gift card" },
];

export function KdsCollectBalanceDialog({
  open,
  onOpenChange,
  displayRef,
  customerName,
  slotLine,
  balanceMinor,
}: Props) {
  const [method, setMethod] = useState<CounterPaymentMethod>("card");

  const ref = displayRef.startsWith("#") ? displayRef : `#${displayRef}`;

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
              <p className="text-sm font-semibold text-orange-950">Amount due</p>
              <span className="rounded-full bg-white px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-orange-800 ring-1 ring-orange-200">
                Pay-later
              </span>
            </div>
            <p className="mt-2 text-3xl font-black tabular-nums tracking-tight text-orange-950">
              {formatGbp(balanceMinor)}
            </p>
          </div>

          <div>
            <p className="text-sm font-bold text-foreground">Payment method</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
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

          <p className="text-xs font-medium leading-relaxed text-muted-foreground">
            SMS receipt will be sent to +44 7xxx xxx921 on payment
          </p>
        </div>

        <DialogFooter className="flex-row justify-end gap-2 border-t border-[#EDE4D8] bg-muted/20 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl font-semibold"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="rounded-xl bg-sky-500 font-bold text-white hover:bg-sky-600"
            onClick={() => onOpenChange(false)}
          >
            Charge {formatGbp(balanceMinor)} &amp; hand over
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
