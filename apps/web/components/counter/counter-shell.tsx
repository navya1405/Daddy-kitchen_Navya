"use client";

import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { KdsLiveClock } from "@/components/kds/kds-live-clock";
import {
  useCurrentOutletCode,
  useOpenOutletPicker,
} from "@/lib/kds/kds-outlet";

type CounterShellProps = {
  children: ReactNode;
};

export function CounterShell({ children }: CounterShellProps) {
  const outletCode = useCurrentOutletCode();
  const openOutletPicker = useOpenOutletPicker();

  return (
    <div className="min-h-screen bg-surface-warm text-foreground">
      <header className="border-b border-border bg-card">
        <div className="flex items-start justify-between gap-4 px-4 py-4 md:px-8">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="mt-1 w-1 shrink-0 self-stretch rounded-full bg-primary md:mt-0 md:w-1.5 md:self-auto md:py-6" />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="text-base font-bold tracking-tight text-foreground md:text-lg">
                  Daddy&apos;s Counter
                </p>
                <Badge className="rounded-full px-3 py-0.5 font-bold">
                  Counter
                </Badge>
              </div>
              <p className="max-w-xl text-sm font-semibold leading-snug text-primary">
                Pickups, handovers, payments
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-2 pt-1">
            <p className="text-xl font-bold tabular-nums tracking-tight">
              <KdsLiveClock />
            </p>
            <button
              className="text-xs font-semibold underline-offset-2 hover:underline"
              type="button"
              onClick={() => openOutletPicker()}
            >
              {outletCode ? `Outlet · ${outletCode}` : "Choose outlet"}
            </button>
          </div>
        </div>
      </header>

      {children}
    </div>
  );
}
