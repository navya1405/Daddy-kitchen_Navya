"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type KdsStationRole = "kitchen" | "counter";

type KdsStationContextValue = {
  role: KdsStationRole | null;
  setRole: (role: KdsStationRole) => void;
  clearRole: () => void;
  hydrated: boolean;
};

const STORAGE_KEY = "primetime:kds-station-role";

const KdsStationContext = createContext<KdsStationContextValue | null>(null);

export function KdsStationProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<KdsStationRole | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw === "kitchen" || raw === "counter") {
        setRoleState(raw);
      }
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  const setRole = useCallback((next: KdsStationRole) => {
    setRoleState(next);
    try {
      sessionStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const clearRole = useCallback(() => {
    setRoleState(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo(
    () => ({ role, setRole, clearRole, hydrated }),
    [role, setRole, clearRole, hydrated],
  );

  return (
    <KdsStationContext.Provider value={value}>{children}</KdsStationContext.Provider>
  );
}

export function useKdsStation() {
  const ctx = useContext(KdsStationContext);
  if (!ctx) {
    throw new Error("useKdsStation must be used within KdsStationProvider.");
  }
  return ctx;
}
