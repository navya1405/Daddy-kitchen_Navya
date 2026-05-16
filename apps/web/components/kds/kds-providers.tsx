"use client";

import type { ReactNode } from "react";

import { KdsStationProvider } from "@/components/kds/kds-station-context";

export function KdsProviders({ children }: { children: ReactNode }) {
  return <KdsStationProvider>{children}</KdsStationProvider>;
}
