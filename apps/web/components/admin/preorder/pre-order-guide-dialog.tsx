"use client";

import { Info } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const GUIDE_STEPS = [
  {
    title: "1. Create a template",
    text: "Use a template for the preorder menu you want to sell, such as a weekend special or festival menu.",
  },
  {
    title: "2. Add menu items",
    text: "Pick existing menu items. Choose whether they stay available for normal delivery or become preorder-only.",
  },
  {
    title: "3. Set payment rules",
    text: "Choose pay now, pay later, or both. Add a deposit only when you need money collected upfront.",
  },
  {
    title: "4. Publish dates",
    text: "Publishing creates real slots for selected dates and times. Slots are independent after publishing.",
  },
  {
    title: "5. Manage published slots",
    text: "Use published slots to watch bookings, pause/resume ordering, or adjust a one-off date if needed.",
  },
];

export function PreOrderGuideDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon-sm" aria-label="How pre-orders work">
          <Info className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>How to operate pre-orders</DialogTitle>
          <DialogDescription>
            Keep daily work template-first. Advanced settings are optional and
            only needed when a menu needs strict limits or special cutoffs.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          {GUIDE_STEPS.map((step) => (
            <div
              key={step.title}
              className="rounded-2xl border border-border bg-surface-warm/50 p-4"
            >
              <h3 className="text-sm font-semibold text-foreground">
                {step.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {step.text}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-xs leading-relaxed text-muted-foreground">
          <p className="font-medium text-foreground">Simple default</p>
          <p className="mt-1">
            For most menus: set mode, add items, publish dates. Leave separate
            advance/pay-later capacities blank unless you need different limits
            for each payment type.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
