import type { Metadata } from "next";
import type { ReactNode } from "react";

import { DeliveryShell } from "@/components/delivery/delivery-shell";
import { OutletSelectorMount } from "@/components/public/outlet-selector-mount";
import { requireKdsMembership } from "@/lib/kds-auth";

export const metadata: Metadata = {
  title: "Delivery · Daddy's Cloud Kitchen",
  description: "Rider delivery workspace.",
};

export const dynamic = "force-dynamic";

export default async function DeliveryLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  await requireKdsMembership("delivery_staff");

  return (
    <div className="min-h-screen bg-surface-warm text-foreground">
      <DeliveryShell>{children}</DeliveryShell>
      <OutletSelectorMount />
    </div>
  );
}
