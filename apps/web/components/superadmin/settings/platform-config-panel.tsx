"use client";

import type { SuperAdminPlatformConfigDto } from "@repo/shared";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Props = {
  config: SuperAdminPlatformConfigDto;
};

// Read-only platform facts (SA-07). These are derived from the country's runtime
// config; the editable settings the SRS once placed here live in their real,
// enforced homes (tax in Pricing Rules, the gateway in runtime/env config), so
// this panel only displays.
export function PlatformConfigPanel({ config }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Platform Configuration</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="flex flex-wrap gap-x-12 gap-y-4 text-[0.8125rem]">
          <ReadOnlyFact label="Default Currency" value={config.currencyCode} />
          <ReadOnlyFact label="Tax Mode" value={config.taxMode} />
          <ReadOnlyFact
            label="Payment Gateway"
            value={config.paymentProvider}
          />
        </dl>
      </CardContent>
    </Card>
  );
}

function ReadOnlyFact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[0.6875rem] uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 text-base font-semibold text-foreground">
        {value}
      </dd>
    </div>
  );
}
