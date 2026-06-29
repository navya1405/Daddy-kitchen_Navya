"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { KdsSession } from "@/lib/kds-auth";
import { getSelectedOutlet } from "@/lib/storage/selected-outlet";
import { useRuntime } from "@/providers/runtime-provider";
import { useOutletSelectorStore } from "@/stores/outlet-selector";

/**
 * KDS outlet resolution.
 *
 * KDS staff are bound to a single outlet through their membership, so the
 * outlet is derived from the signed-in session via `KdsSessionProvider`. When
 * no session is provided (e.g. delivery/counter surfaces that still rely on the
 * public picker) we fall back to the localStorage-backed selection used by the
 * guest-ordering flow.
 */

const DEMO_FALLBACK_CODE = process.env.NEXT_PUBLIC_KDS_DEMO_OUTLET ?? null;

const KdsSessionContext = createContext<KdsSession | null>(null);

export function KdsSessionProvider({
  value,
  children,
}: {
  value: KdsSession;
  children: ReactNode;
}) {
  return (
    <KdsSessionContext.Provider value={value}>
      {children}
    </KdsSessionContext.Provider>
  );
}

export function useKdsSession(): KdsSession | null {
  return useContext(KdsSessionContext);
}

export function useCurrentOutletCode(): string {
  const session = useContext(KdsSessionContext);
  const runtime = useRuntime();
  const [code, setCode] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setCode(getSelectedOutlet(runtime.market)?.selectedOutletCode ?? null);

    const unsub = useOutletSelectorStore.subscribe((state, prev) => {
      if (prev.open && !state.open) {
        setCode(getSelectedOutlet(runtime.market)?.selectedOutletCode ?? null);
      }
    });
    return unsub;
  }, [runtime.market]);

  // Gate on mount so the first client render matches the server render and we
  // don't enable data queries during hydration (which would mismatch).
  if (!mounted) return "";

  // Prefer the outlet assigned to the signed-in KDS user.
  if (session?.outlet?.code) {
    return session.outlet.code;
  }

  return code ?? DEMO_FALLBACK_CODE ?? "";
}

export function useOpenOutletPicker() {
  return useOutletSelectorStore((s) => s.openDialog);
}
