"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { KdsStationPickerScreen } from "@/components/kds/kds-station-picker-screen";
import { useKdsStation } from "@/components/kds/kds-station-context";
import { KDS_COUNTER_PATH, KDS_KITCHEN_INCOMING } from "@/components/kds/kds-routes";

export function KdsHomeEntry() {
  const { role, hydrated } = useKdsStation();
  const router = useRouter();

  useEffect(() => {
    if (!hydrated) return;
    if (role === "kitchen") {
      router.replace(KDS_KITCHEN_INCOMING);
    }
    if (role === "counter") {
      router.replace(KDS_COUNTER_PATH);
    }
  }, [hydrated, role, router]);

  if (!hydrated) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center px-6">
        <p className="text-sm font-medium text-muted-foreground">Loading workspace…</p>
      </div>
    );
  }

  if (role === "kitchen" || role === "counter") {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center px-6">
        <p className="text-sm font-medium text-muted-foreground">Opening station…</p>
      </div>
    );
  }

  return <KdsStationPickerScreen />;
}
