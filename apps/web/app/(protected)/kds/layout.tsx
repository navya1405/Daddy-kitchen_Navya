import type { Metadata } from "next";
import type { ReactNode } from "react";

import { KdsShell } from "@/components/kds/kds-shell";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { requireKdsMembership } from "@/lib/kds-auth";
import { KdsSessionProvider } from "@/lib/kds/kds-outlet";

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
  const membershipResult = await requireKdsMembership("kitchen_staff");

  if (membershipResult.status === "unavailable") {
    return <WorkspaceUnavailablePanel message={membershipResult.message} />;
  }

  return (
    <KdsSessionProvider value={membershipResult.session}>
      <div className="min-h-screen bg-surface-warm text-foreground">
        <KdsShell>{children}</KdsShell>
      </div>
    </KdsSessionProvider>
  );
}

function WorkspaceUnavailablePanel({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-surface-warm p-6 text-foreground">
      <PageStatusPanel
        title="Kitchen display unavailable"
        description={message}
      />
    </div>
  );
}
