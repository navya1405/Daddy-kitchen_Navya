"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useKdsStation } from "@/components/kds/kds-station-context";
import {
  KDS_COUNTER_PATH,
  KDS_KITCHEN_INCOMING,
} from "@/components/kds/kds-routes";

type StationPick = "counter" | "kitchen";

export function KdsStationPickerScreen() {
  const router = useRouter();
  const { setRole } = useKdsStation();
  const [selected, setSelected] = useState<StationPick | null>("counter");

  function onContinue() {
    if (!selected) return;
    setRole(selected);
    if (selected === "counter") {
      router.push(KDS_COUNTER_PATH);
    } else {
      router.push(KDS_KITCHEN_INCOMING);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-3xl flex-col justify-center px-4 py-10 md:px-8">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
          Welcome, Priya
        </h1>
        <p className="mt-2 text-base font-medium text-muted-foreground">
          Which station are you on today?
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5">
        <button
          type="button"
          onClick={() => setSelected("counter")}
          className={cn(
            "flex flex-col items-stretch rounded-3xl border-2 bg-white p-6 text-left shadow-sm transition-all",
            selected === "counter"
              ? "border-sky-400 bg-sky-50/60 ring-2 ring-sky-200/80"
              : "border-[#E8DFD0] hover:border-sky-200",
          )}
        >
          <div className="flex items-start gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xl font-bold text-sky-800">
              C
            </span>
            <div className="min-w-0">
              <p className="text-lg font-bold text-foreground">Counter</p>
              <p className="mt-1 text-sm font-medium leading-relaxed text-muted-foreground">
                Handovers, pickups, walk-ins, pre-order collection
              </p>
            </div>
          </div>
          <div className="mt-6">
            {selected === "counter" ? (
              <span className="inline-flex rounded-full bg-sky-500 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
                Selected
              </span>
            ) : (
              <span className="text-xs font-semibold text-muted-foreground">
                Tap to select
              </span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSelected("kitchen")}
          className={cn(
            "flex flex-col items-stretch rounded-3xl border-2 bg-white p-6 text-left shadow-sm transition-all",
            selected === "kitchen"
              ? "border-amber-300 bg-amber-50/50 ring-2 ring-amber-200/80"
              : "border-[#E8DFD0] hover:border-amber-200",
          )}
        >
          <div className="flex items-start gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xl font-bold text-amber-900">
              K
            </span>
            <div className="min-w-0">
              <p className="text-lg font-bold text-foreground">Kitchen</p>
              <p className="mt-1 text-sm font-medium leading-relaxed text-muted-foreground">
                Prepare orders, mark ready, KDS queue
              </p>
            </div>
          </div>
          <div className="mt-6">
            {selected === "kitchen" ? (
              <span className="inline-flex rounded-full bg-amber-600 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
                Selected
              </span>
            ) : (
              <span className="text-xs font-semibold text-muted-foreground">
                Tap to select
              </span>
            )}
          </div>
        </button>
      </div>

      <div className="mt-10 flex justify-center">
        <Button
          type="button"
          disabled={!selected}
          className="h-12 min-w-[min(24rem,calc(100vw-2rem))] rounded-2xl bg-sky-500 text-base font-bold text-white hover:bg-sky-600"
          onClick={onContinue}
        >
          Continue →
        </Button>
      </div>

      <p className="mt-8 text-center text-xs font-medium text-muted-foreground">
        Your choice is logged for the shift
      </p>
    </div>
  );
}
