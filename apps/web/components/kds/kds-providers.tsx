"use client";

import type { ReactNode } from "react";

import { KdsStationProvider } from "@/components/kds/kds-station-context";
import { KdsWorkspaceProvider } from "@/components/kds/kds-workspace-context";

export function KdsProviders({ children }: { children: ReactNode }) {
  return (
    <KdsStationProvider>
      <KdsWorkspaceProvider>{children}</KdsWorkspaceProvider>
    </KdsStationProvider>
  );
}
