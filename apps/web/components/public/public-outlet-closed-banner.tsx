"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { OutletClosedNotice } from "@/components/public/outlet-closed-notice";
import { useOutletStatus } from "@/hooks/use-outlets";
import { parsePublicQuickMode } from "@/lib/public-quick-mode";
import { getSelectedOutlet } from "@/lib/storage/selected-outlet";
import { useRuntime } from "@/providers/runtime-provider";
import { useOutletSelectorStore } from "@/stores/outlet-selector";

export function PublicOutletClosedBanner() {
  const runtime = useRuntime();
  const searchParams = useSearchParams();
  const quickMode = parsePublicQuickMode(
    searchParams.get("mode") ?? searchParams.get("quick"),
  );
  const [code, setCode] = useState<string | null>(null);
  const status = useOutletStatus(code, { enabled: quickMode !== "pre-order" });

  useEffect(() => {
    setCode(getSelectedOutlet(runtime.market)?.selectedOutletCode ?? null);
    const unsub = useOutletSelectorStore.subscribe((state, prev) => {
      if (prev.open && !state.open) {
        setCode(getSelectedOutlet(runtime.market)?.selectedOutletCode ?? null);
      }
    });
    return unsub;
  }, [runtime.market]);

  if (
    quickMode === "pre-order" ||
    !status.data ||
    status.data.availability.instantOrderingOpen
  ) {
    return null;
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-2 sm:px-6">
      <OutletClosedNotice
        availability={status.data.availability}
        locale={runtime.locale}
        prominent
        scheduledClosedMessage="Delivery and takeaway are temporarily unavailable."
      />
    </div>
  );
}
