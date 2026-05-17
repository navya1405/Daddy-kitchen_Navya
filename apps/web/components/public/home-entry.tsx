"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { HomeHero } from "@/components/public/home-hero";
import { getSelectedOutlet } from "@/lib/storage/selected-outlet";
import { useRuntime } from "@/providers/runtime-provider";
import { useOutletSelectorStore } from "@/stores/outlet-selector";
import { publicQuickModeToUrlMode, type PublicQuickMode } from "@/lib/public-quick-mode";

type HomeEntryProps = {
  quickMode: PublicQuickMode;
  fallbackOutletCode: string | null;
};

export function HomeEntry({ quickMode, fallbackOutletCode }: HomeEntryProps) {
  const router = useRouter();
  const runtime = useRuntime();
  const openDialog = useOutletSelectorStore((s) => s.openDialog);
  const [persistedCode, setPersistedCode] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const modeQs = useMemo(() => {
    if (quickMode === "delivery") return "";
    return `?mode=${publicQuickModeToUrlMode(quickMode)}`;
  }, [quickMode]);

  useEffect(() => {
    const stored = getSelectedOutlet(runtime.market);
    if (stored) {
      setPersistedCode(stored.selectedOutletCode);
    } else {
      openDialog();
    }
    setHydrated(true);
  }, [runtime.market, openDialog]);

  function handleOrderRequest() {
    if (persistedCode) {
      router.push(`/outlets/${persistedCode}${modeQs}`);
      return;
    }
    openDialog();
  }

  // While hydrating, fall back to a sensible href so SSR + first paint match.
  const orderHref = persistedCode
    ? `/outlets/${persistedCode}${modeQs}`
    : fallbackOutletCode
      ? `/outlets/${fallbackOutletCode}${modeQs}`
      : "/search";

  return (
    <HomeHero
      orderHref={orderHref}
      onOrderRequest={hydrated ? handleOrderRequest : undefined}
      quickMode={quickMode}
      variant="merged"
    />
  );
}
