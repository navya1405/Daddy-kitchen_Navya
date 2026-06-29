"use client";

import type { Market } from "@repo/shared";

import { PlatformConfigPanel } from "@/components/superadmin/settings/platform-config-panel";
import { RecentAuditLogPanel } from "@/components/superadmin/settings/recent-audit-log-panel";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { usePlatformConfig } from "@/hooks/superadmin/settings/use-settings";

type Props = { market: Market };

const COUNTRY_LABEL: Record<Market, string> = {
  UK: "United Kingdom",
  IN: "India",
};

export function SettingsManager({ market }: Props) {
  const { data, isLoading, isError } = usePlatformConfig(market);

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-xl font-bold text-foreground sm:text-2xl">
          Global Settings
        </h2>
        <p className="mt-1 text-[0.8125rem] text-muted-foreground">
          Platform configuration · {COUNTRY_LABEL[market]} · Applies within ~60s
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div>
          {isLoading ? (
            <Card>
              <CardHeader>
                <Skeleton className="h-5 w-48" />
              </CardHeader>
              <CardContent className="space-y-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full" />
                ))}
              </CardContent>
            </Card>
          ) : isError || !data ? (
            <PageStatusPanel
              title="Could not load configuration"
              description="The platform configuration could not be loaded. Refresh to try again."
            />
          ) : (
            <PlatformConfigPanel config={data} />
          )}
        </div>

        <RecentAuditLogPanel market={market} />
      </div>
    </div>
  );
}
