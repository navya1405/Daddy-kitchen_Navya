"use client";

import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { KdsLiveClock } from "@/components/kds/kds-live-clock";
import { RefreshButton } from "@/components/shared/refresh-button";
import { StaffProfileMenu } from "@/components/kds/staff-profile-menu";
import { useKdsSession } from "@/lib/kds/kds-outlet";

type CounterShellProps = {
  children: ReactNode;
};

export function CounterShell({ children }: CounterShellProps) {
  const session = useKdsSession();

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

          <div className="flex shrink-0 items-start gap-3 pt-1">
            <div className="flex flex-col items-end gap-1">
              <p className="text-xl font-bold tabular-nums tracking-tight">
                <KdsLiveClock />
              </p>
              <p className="text-xs font-semibold text-muted-foreground">
                {session?.outlet
                  ? `Outlet · ${session.outlet.code}`
                  : "No outlet assigned"}
              </p>
            </div>
            <RefreshButton queryKey={["kds"]} label="Refresh orders" />
            <StaffProfileMenu />
          </div>
        </div>
      </header>

      {children}
    </div>
  );
}
