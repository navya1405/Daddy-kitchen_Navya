"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, Loader2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useOutlets } from "@/hooks/use-outlets";
import { useServiceability } from "@/hooks/use-serviceability";
import { useRuntime } from "@/providers/runtime-provider";
import { setSelectedOutlet } from "@/lib/storage/selected-outlet";

const GEOLOCATION_TIMEOUT_MS = 6000;

type Phase = "locating" | "manual" | "unserviceable";

type OutletSelectorDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelected: (code: string) => void;
};

export function OutletSelectorDialog({
  open,
  onOpenChange,
  onSelected,
}: OutletSelectorDialogProps) {
  const runtime = useRuntime();
  const [phase, setPhase] = useState<Phase>("locating");
  const [unserviceableReason, setUnserviceableReason] = useState<string | null>(null);
  const outletsQuery = useOutlets();
  const serviceability = useServiceability();
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!open) {
      attemptedRef.current = false;
      setPhase("locating");
      setUnserviceableReason(null);
      return;
    }

    if (attemptedRef.current) return;
    attemptedRef.current = true;

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setPhase("manual");
      return;
    }

    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        setPhase("manual");
      }
    }, GEOLOCATION_TIMEOUT_MS);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);

        try {
          const result = await serviceability.mutateAsync({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });

          if (result.serviceable && result.outlet) {
            setSelectedOutlet(result.outlet.code, runtime.market);
            onSelected(result.outlet.code);
            return;
          }

          setUnserviceableReason(
            result.reason ?? "We don't deliver to your location yet.",
          );
          setPhase("unserviceable");
        } catch {
          setPhase("manual");
        }
      },
      () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        setPhase("manual");
      },
      { timeout: GEOLOCATION_TIMEOUT_MS, maximumAge: 60_000 },
    );

    return () => {
      settled = true;
      window.clearTimeout(timer);
    };
  }, [open, runtime.market, serviceability, onSelected]);

  function handlePick(code: string) {
    setSelectedOutlet(code, runtime.market);
    onSelected(code);
  }

  const showManualList = phase === "manual" || phase === "unserviceable";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="size-4 text-primary" />
            {phase === "locating"
              ? "Finding your nearest outlet"
              : "Choose your outlet"}
          </DialogTitle>
          <DialogDescription>
            {phase === "locating"
              ? "Allow location access for the closest serviceable outlet."
              : phase === "unserviceable"
                ? unserviceableReason ?? "We don't deliver to your area yet — pick an outlet to browse."
                : "Pick an outlet to start browsing the menu."}
          </DialogDescription>
        </DialogHeader>

        {phase === "locating" ? (
          <div className="flex items-center gap-3 py-6 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Detecting your location…
          </div>
        ) : null}

        {showManualList ? (
          <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
            {outletsQuery.isLoading ? (
              <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Loading outlets…
              </div>
            ) : outletsQuery.isError ? (
              <div className="space-y-3 py-2">
                <p className="text-sm text-destructive">
                  Couldn&apos;t load outlets. Please try again.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => outletsQuery.refetch()}
                >
                  Retry
                </Button>
              </div>
            ) : outletsQuery.data && outletsQuery.data.length > 0 ? (
              outletsQuery.data.map((outlet) => (
                <button
                  key={outlet.id}
                  type="button"
                  onClick={() => handlePick(outlet.code)}
                  className="flex flex-col items-start rounded-lg border border-border bg-card px-3 py-2.5 text-left transition hover:border-primary hover:bg-muted"
                >
                  <span className="text-sm font-semibold text-foreground">
                    {outlet.name}
                  </span>
                  {outlet.city || outlet.address ? (
                    <span className="text-xs text-muted-foreground">
                      {outlet.city ?? outlet.address}
                    </span>
                  ) : null}
                </button>
              ))
            ) : (
              <p className="py-4 text-sm text-muted-foreground">
                No outlets available right now.
              </p>
            )}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
