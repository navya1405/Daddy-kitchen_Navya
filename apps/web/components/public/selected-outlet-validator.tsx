"use client";

import { useEffect, useState } from "react";

import { useOutletStatus } from "@/hooks/use-outlets";
import {
  clearSelectedOutlet,
  getSelectedOutlet,
} from "@/lib/storage/selected-outlet";
import { useRuntime } from "@/providers/runtime-provider";
import { useOutletSelectorStore } from "@/stores/outlet-selector";

export function SelectedOutletValidator() {
  const runtime = useRuntime();
  const [code, setCode] = useState<string | null>(null);
  const status = useOutletStatus(code);

  useEffect(() => {
    setCode(getSelectedOutlet(runtime.market)?.selectedOutletCode ?? null);
    const unsub = useOutletSelectorStore.subscribe((state, prev) => {
      if (prev.open && !state.open) {
        setCode(getSelectedOutlet(runtime.market)?.selectedOutletCode ?? null);
      }
    });
    return unsub;
  }, [runtime.market]);

  useEffect(() => {
    if (!status.data || status.data.active) return;
    clearSelectedOutlet();
    setCode(null);
  }, [status.data]);

  return null;
}
