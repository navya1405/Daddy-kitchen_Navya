import type { Metadata } from "next";
import type { ReactNode } from "react";

import { CounterShell } from "@/components/counter/counter-shell";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { requireKdsMembership } from "@/lib/kds-auth";
import { KdsSessionProvider } from "@/lib/kds/kds-outlet";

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
  const membershipResult = await requireKdsMembership("counter_staff");

  if (membershipResult.status === "unavailable") {
    return <WorkspaceUnavailablePanel message={membershipResult.message} />;
  }

  return (
    <KdsSessionProvider value={membershipResult.session}>
      <div className="min-h-screen bg-surface-warm text-foreground">
        <CounterShell>{children}</CounterShell>
      </div>
    </KdsSessionProvider>
  );
}

function WorkspaceUnavailablePanel({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-surface-warm p-6 text-foreground">
      <PageStatusPanel title="Counter unavailable" description={message} />
    </div>
  );
}
