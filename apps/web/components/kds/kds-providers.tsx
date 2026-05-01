"use client";

import type { ReactNode } from "react";

import { KdsWorkspaceProvider } from "@/components/kds/kds-workspace-context";

export function KdsProviders({ children }: { children: ReactNode }) {
  return <KdsWorkspaceProvider>{children}</KdsWorkspaceProvider>;
}
