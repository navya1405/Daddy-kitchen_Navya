"use client";

import { useEffect, useState } from "react";

import { getSelectedOutlet } from "@/lib/storage/selected-outlet";
import { useRuntime } from "@/providers/runtime-provider";
import { useOutletSelectorStore } from "@/stores/outlet-selector";

/**
 * KDS outlet resolution.
 *
 * Reuses the public outlet picker the guest-ordering flow already wires up:
 * - selection is persisted in localStorage + `dk_selected_outlet` cookie via
 *   `lib/storage/selected-outlet.ts`
 * - the picker dialog is mounted globally and controlled by
 *   `useOutletSelectorStore`
 *
 * When the API gets auth, swap these helpers to derive the outlet from the
 * session - no service or hook signature needs to change.
 */

const DEMO_FALLBACK_CODE = process.env.NEXT_PUBLIC_KDS_DEMO_OUTLET ?? null;

export function useCurrentOutletCode(): string {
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

  if (!mounted) return "";
  return code ?? DEMO_FALLBACK_CODE ?? "";
}

export function useOpenOutletPicker() {
  return useOutletSelectorStore((s) => s.openDialog);
}
