import type { Metadata } from "next";
import type { ReactNode } from "react";

import { KdsShell } from "@/components/kds/kds-shell";
import { OutletSelectorMount } from "@/components/public/outlet-selector-mount";
import { requireKdsMembership } from "@/lib/kds-auth";

export const metadata: Metadata = {
  title: "Kitchen Display · Daddy's Cloud Kitchen",
  description: "Kitchen display workspace.",
};

export const dynamic = "force-dynamic";

export default async function KdsLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  await requireKdsMembership("kitchen_staff");

  return (
    <div className="min-h-screen bg-surface-warm text-foreground">
      <KdsShell>{children}</KdsShell>
      <OutletSelectorMount />
    </div>
  );
}
