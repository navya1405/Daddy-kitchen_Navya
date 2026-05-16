import type { Metadata } from "next";

import { KdsProviders } from "@/components/kds/kds-providers";
import { KdsWorkspaceShell } from "@/components/kds/kds-workspace-shell";
import { OutletSelectorMount } from "@/components/public/outlet-selector-mount";

export const metadata: Metadata = {
  title: "Kitchen Display · Daddy's Cloud Kitchen",
  description: "Kitchen display prototype screens (static route).",
};

export const dynamic = "force-dynamic";

export default function KdsAreaLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-[100vh] bg-surface-warm text-foreground">
      <KdsProviders>
        <KdsWorkspaceShell>{children}</KdsWorkspaceShell>
        <OutletSelectorMount />
      </KdsProviders>
    </div>
  );
}
