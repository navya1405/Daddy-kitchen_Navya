import type { Metadata } from "next";
import type { ReactNode } from "react";

import { DeliveryShell } from "@/components/delivery/delivery-shell";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { requireKdsMembership } from "@/lib/kds-auth";
import { KdsSessionProvider } from "@/lib/kds/kds-outlet";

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
  const membershipResult = await requireKdsMembership("delivery_staff");

  if (membershipResult.status === "unavailable") {
    return <WorkspaceUnavailablePanel message={membershipResult.message} />;
  }

  return (
    <KdsSessionProvider value={membershipResult.session}>
      <div className="min-h-screen bg-surface-warm text-foreground">
        <DeliveryShell>{children}</DeliveryShell>
      </div>
    </KdsSessionProvider>
  );
}

function WorkspaceUnavailablePanel({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-surface-warm p-6 text-foreground">
      <PageStatusPanel
        title="Delivery workspace unavailable"
        description={message}
      />
    </div>
  );
}
