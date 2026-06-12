"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MapPin, PenLine } from "lucide-react";
import type { PublicOutletMetadataDto } from "@repo/shared";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DeliveryAddressFormFields } from "@/components/shared/delivery-address-form-fields";
import { Button } from "@/components/ui/button";
import { useOutlets } from "@/hooks/use-outlets";
import { useServiceability } from "@/hooks/use-serviceability";
import {
  EMPTY_DELIVERY_ADDRESS_DRAFT,
  deliveryAddressGeocodeQuery,
  validateDeliveryAddressDraft,
  type DeliveryAddressDraft,
} from "@/lib/delivery-address-draft";
import { setSelectedOutlet } from "@/lib/storage/selected-outlet";
import { useRuntime } from "@/providers/runtime-provider";

const GEOLOCATION_TIMEOUT_MS = 6000;

type Phase = "locating" | "manual_address" | "manual" | "unserviceable";

type OutletSelectorDialogProps = {
  open: boolean;
  startWithManualAddress: boolean;
  initialOutlets: PublicOutletMetadataDto[];
  onOpenChange: (open: boolean) => void;
  onSelected: (code: string) => void;
};

export function OutletSelectorDialog({
  open,
  startWithManualAddress,
  initialOutlets,
  onOpenChange,
  onSelected,
}: OutletSelectorDialogProps) {
  const runtime = useRuntime();
  const [phase, setPhase] = useState<Phase>("locating");
  const [unserviceableReason, setUnserviceableReason] = useState<string | null>(
    null,
  );
  const [addressForm, setAddressForm] = useState<DeliveryAddressDraft>(
    EMPTY_DELIVERY_ADDRESS_DRAFT,
  );
  const [addressFormError, setAddressFormError] = useState<string | null>(null);
  const [addressLookupBusy, setAddressLookupBusy] = useState(false);

  const serviceability = useServiceability();
  const attemptedRef = useRef(false);
  const geoRunIdRef = useRef(0);
  const locateTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      geoRunIdRef.current += 1;
      if (locateTimerRef.current !== null) {
        clearTimeout(locateTimerRef.current);
        locateTimerRef.current = null;
      }
      attemptedRef.current = false;
      setPhase("locating");
      setUnserviceableReason(null);
      setAddressForm(EMPTY_DELIVERY_ADDRESS_DRAFT);
      setAddressFormError(null);
      setAddressLookupBusy(false);
      return;
    }

    if (startWithManualAddress) {
      attemptedRef.current = true;
      setPhase("manual_address");
      return;
    }

    if (attemptedRef.current) return;
    attemptedRef.current = true;

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setPhase("manual");
      return;
    }

    const runId = ++geoRunIdRef.current;

    locateTimerRef.current = window.setTimeout(() => {
      locateTimerRef.current = null;
      if (geoRunIdRef.current !== runId) return;
      setPhase("manual");
    }, GEOLOCATION_TIMEOUT_MS);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (geoRunIdRef.current !== runId) return;
        if (locateTimerRef.current !== null) {
          clearTimeout(locateTimerRef.current);
          locateTimerRef.current = null;
        }

        try {
          const result = await serviceability.mutateAsync({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });

          if (geoRunIdRef.current !== runId) return;

          if (result.serviceable && result.outlet) {
            setSelectedOutlet(result.outlet.code, runtime.market, {
              name: result.outlet.name,
            });
            onSelected(result.outlet.code);
            return;
          }

          setUnserviceableReason(
            result.reason ?? "We don't deliver to your location yet.",
          );
          setPhase("unserviceable");
        } catch {
          if (geoRunIdRef.current !== runId) return;
          setPhase("manual");
        }
      },
      () => {
        if (geoRunIdRef.current !== runId) return;
        if (locateTimerRef.current !== null) {
          clearTimeout(locateTimerRef.current);
          locateTimerRef.current = null;
        }
        setPhase("manual");
      },
      { timeout: GEOLOCATION_TIMEOUT_MS, maximumAge: 60_000 },
    );

    return () => {
      geoRunIdRef.current += 1;
      if (locateTimerRef.current !== null) {
        clearTimeout(locateTimerRef.current);
        locateTimerRef.current = null;
      }
    };
  }, [
    open,
    runtime.market,
    serviceability,
    onSelected,
    startWithManualAddress,
  ]);

  function skipToManualAddress() {
    geoRunIdRef.current += 1;
    if (locateTimerRef.current !== null) {
      clearTimeout(locateTimerRef.current);
      locateTimerRef.current = null;
    }
    attemptedRef.current = true;
    setPhase("manual_address");
  }

  function handlePick(code: string) {
    const outlet = outletsQuery.data?.find((entry) => entry.code === code);
    setSelectedOutlet(code, runtime.market, {
      name: outlet?.name ?? null,
      city: outlet?.city ?? null,
    });
    onSelected(code);
  }

  async function handleAddressSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAddressFormError(null);

    const validationError = validateDeliveryAddressDraft(addressForm);
    if (validationError) {
      setAddressFormError(validationError);
      return;
    }

    const query = deliveryAddressGeocodeQuery(addressForm);
    if (query.length < 4) {
      setAddressFormError(
        "Add a bit more detail to your address and try again.",
      );
      return;
    }

    setAddressLookupBusy(true);
    try {
      const geoRes = await fetch("/api/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const geoJson = (await geoRes.json()) as {
        data?: { latitude: number; longitude: number };
        error?: string;
      };

      if (!geoRes.ok || !geoJson.data) {
        setAddressFormError(
          geoJson.error ?? "Could not look up that address. Try again.",
        );
        return;
      }

      const result = await serviceability.mutateAsync({
        latitude: geoJson.data.latitude,
        longitude: geoJson.data.longitude,
      });

      if (result.serviceable && result.outlet) {
        setSelectedOutlet(result.outlet.code, runtime.market, {
          name: result.outlet.name,
        });
        onSelected(result.outlet.code);
        return;
      }

      setUnserviceableReason(
        result.reason ?? "We don't deliver to your location yet.",
      );
      setPhase("unserviceable");
    } catch {
      setAddressFormError("Something went wrong. Please try again.");
    } finally {
      setAddressLookupBusy(false);
    }
  }

  const showOutletList = phase === "manual" || phase === "unserviceable";
  const outletsQuery = useOutlets({
    enabled: showOutletList,
    initialData: initialOutlets,
  });

  const dialogTitle =
    phase === "locating"
      ? "Finding your nearest outlet"
      : phase === "manual_address"
        ? "Add address"
        : "Choose your outlet";

  const dialogDescription =
    phase === "locating"
      ? "Allow location access for the closest serviceable outlet."
      : phase === "manual_address"
        ? `We search within your market (${runtime.market === "UK" ? "United Kingdom" : "India"}) and match the nearest kitchen.`
        : phase === "unserviceable"
          ? (unserviceableReason ??
            "We don't deliver to your area yet — pick an outlet to browse.")
          : "Pick an outlet to start browsing the menu.";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="size-4 text-primary" />
            {dialogTitle}
          </DialogTitle>
          <DialogDescription>{dialogDescription}</DialogDescription>
        </DialogHeader>

        {phase === "locating" ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 py-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Detecting your location…
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={skipToManualAddress}
            >
              <PenLine className="mr-2 size-4" aria-hidden />
              Enter address manually
            </Button>
          </div>
        ) : null}

        {phase === "manual_address" ? (
          <form className="space-y-4" onSubmit={handleAddressSubmit}>
            <DeliveryAddressFormFields
              idPrefix="outlet-selector"
              value={addressForm}
              onChange={setAddressForm}
              disabled={addressLookupBusy}
            />

            {addressFormError ? (
              <p className="text-sm text-destructive">{addressFormError}</p>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="submit"
                className="w-full sm:flex-1"
                disabled={addressLookupBusy}
              >
                {addressLookupBusy ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Looking up address…
                  </>
                ) : (
                  "Find nearest outlet"
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full sm:w-auto"
                disabled={addressLookupBusy}
                onClick={() => setPhase("manual")}
              >
                Choose from list
              </Button>
            </div>
            <p className="text-[0.65rem] leading-relaxed text-muted-foreground">
              Address search uses OpenStreetMap data (© OpenStreetMap
              contributors).
            </p>
          </form>
        ) : null}

        {showOutletList ? (
          <div className="space-y-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full gap-2"
              onClick={() => setPhase("manual_address")}
            >
              <PenLine className="size-4" aria-hidden />
              Add address
            </Button>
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
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
