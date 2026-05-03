"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { Market } from "@repo/shared";

export type ClientRuntime = {
  market: Market;
  currency: string;
  locale: string;
  apiUrl: string;
  apiBasePath: string;
};

const RuntimeContext = createContext<ClientRuntime | null>(null);

export function RuntimeProvider({
  value,
  children,
}: {
  value: ClientRuntime;
  children: ReactNode;
}) {
  return (
    <RuntimeContext.Provider value={value}>{children}</RuntimeContext.Provider>
  );
}

export function useRuntime(): ClientRuntime {
  const ctx = useContext(RuntimeContext);
  if (!ctx) {
    throw new Error("useRuntime must be used within a RuntimeProvider");
  }
  return ctx;
}
