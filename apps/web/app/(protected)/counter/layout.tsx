import type { Metadata } from "next";
import type { ReactNode } from "react";

import { CounterShell } from "@/components/counter/counter-shell";
import { OutletSelectorMount } from "@/components/public/outlet-selector-mount";
import { requireKdsMembership } from "@/lib/kds-auth";

export const metadata: Metadata = {
  title: "Counter · Daddy's Cloud Kitchen",
  description: "Counter handover workspace.",
};

export const dynamic = "force-dynamic";

export default async function CounterLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  await requireKdsMembership("counter_staff");

  return (
    <div className="min-h-screen bg-surface-warm text-foreground">
      <CounterShell>{children}</CounterShell>
      <OutletSelectorMount />
    </div>
  );
}
