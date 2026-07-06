"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { LocateFixed, MapPin, Search } from "lucide-react";
import type { PublicOutletMetadataDto } from "@repo/shared";

import { OutletListSkeleton } from "@/components/public/outlet-list-skeleton";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, fieldErrorInputClass } from "@/components/shared/field-error";
import { useOutlets } from "@/hooks/use-outlets";
import { useServiceability } from "@/hooks/use-serviceability";
import { formatPostalCodeInput } from "@/lib/postal-code";
import {
  clearFieldError,
  FIELD_LIMITS,
  validateTextField,
} from "@/lib/form-validation";
import {
  getSelectedOutlet,
  setSelectedOutlet,
} from "@/lib/storage/selected-outlet";
import { useRuntime } from "@/providers/runtime-provider";
import { useCartStore } from "@/stores/cart";

type OutletSelectorDialogProps = {
  open: boolean;
  initialOutlets: PublicOutletMetadataDto[];
  onOpenChange: (open: boolean) => void;
  onSelected: (code: string) => void;
};

type LocationStatus =
  | "idle"
  | "locating"
  | "denied"
  | "unsupported"
  | "unavailable"
  | "not-serviceable"
  | "error";

export function OutletSelectorDialog({
  open,
  initialOutlets,
  onOpenChange,
  onSelected,
}: OutletSelectorDialogProps) {
  const runtime = useRuntime();
  const outletsQuery = useOutlets({ enabled: open, initialData: initialOutlets });
  const serviceability = useServiceability();
  const [locationAttempted, setLocationAttempted] = useState(false);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>("idle");
  const [postalCode, setPostalCode] = useState("");
  const [showManualList, setShowManualList] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string | undefined>
  >({});

  const handlePick = useCallback(
    (code: string, display?: { name?: string | null; city?: string | null }) => {
      const outlet = outletsQuery.data?.find((entry) => entry.code === code);
      const previousCode = getSelectedOutlet(runtime.market)?.selectedOutletCode;
      if (previousCode && previousCode !== code) {
        useCartStore.getState().clearCart();
      }
      setSelectedOutlet(code, runtime.market, {
        name: display?.name ?? outlet?.name ?? null,
        city: display?.city ?? outlet?.city ?? null,
      });
      onSelected(code);
    },
    [onSelected, outletsQuery.data, runtime.market],
  );

  useEffect(() => {
    if (!open || locationAttempted) return;
    setLocationAttempted(true);

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationStatus("unsupported");
      return;
    }

    let cancelled = false;
    setLocationStatus("locating");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        serviceability
          .mutateAsync({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          })
          .then((result) => {
            if (cancelled) return;
            if (result.serviceable && result.outlet?.code) {
              handlePick(result.outlet.code, { name: result.outlet.name });
              return;
            }
            setLocationStatus("not-serviceable");
          })
          .catch(() => {
            if (!cancelled) setLocationStatus("error");
          });
      },
      (error) => {
        if (cancelled) return;
        setLocationStatus(
          error.code === error.PERMISSION_DENIED ? "denied" : "unavailable",
        );
      },
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 10_000 },
    );

    return () => {
      cancelled = true;
    };
  }, [handlePick, locationAttempted, open, serviceability]);

  async function handlePostalCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const postalLabel = runtime.market === "IN" ? "pincode" : "postcode";
    const trimmedPostalCode = formatPostalCodeInput(
      postalCode,
      runtime.market,
    ).trim();
    const postalError = validateTextField(trimmedPostalCode, {
      required: `Enter your ${postalLabel}.`,
      max: FIELD_LIMITS.postalCode,
    });
    if (postalError) {
      setFieldErrors({ postalCode: postalError });
      return;
    }
    setFieldErrors({});
    setPostalCode(trimmedPostalCode);

    try {
      const result = await serviceability.mutateAsync({
        postalCode: trimmedPostalCode,
      });
      if (result.serviceable && result.outlet?.code) {
        handlePick(result.outlet.code, { name: result.outlet.name });
        return;
      }
      setLocationStatus("not-serviceable");
    } catch {
      setLocationStatus("error");
    }
  }

  const isCheckingPostalCode =
    serviceability.isPending && locationStatus !== "locating";
  const statusMessage = getLocationStatusMessage(locationStatus, runtime.market);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="size-4 text-primary" />
            Find your nearest outlet
          </DialogTitle>
          <DialogDescription>
            We&apos;ll use your location or postal code to pick the right outlet.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <LocateFixed className="size-4" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Use your current location
                </p>
                <p className="text-xs leading-5 text-muted-foreground">
                  {statusMessage}
                </p>
              </div>
            </div>
          </div>

          <form className="space-y-2" onSubmit={handlePostalCodeSubmit}>
            <label
              htmlFor="outlet-postal-code"
              className="text-sm font-medium text-foreground"
            >
              Or enter your {runtime.market === "IN" ? "pincode" : "postcode"}
            </label>
            <div className="flex gap-2">
              <Input
                id="outlet-postal-code"
                value={postalCode}
                onChange={(event) => {
                  setPostalCode(
                    formatPostalCodeInput(event.target.value, runtime.market),
                  );
                  setFieldErrors((prev) => clearFieldError(prev, "postalCode"));
                }}
                placeholder={runtime.market === "IN" ? "560001" : "SW1A 1AA"}
                autoComplete="postal-code"
                maxLength={FIELD_LIMITS.postalCode}
                aria-invalid={Boolean(fieldErrors.postalCode)}
                className={fieldErrorInputClass(Boolean(fieldErrors.postalCode))}
              />
              <Button
                type="submit"
                disabled={isCheckingPostalCode}
              >
                <Search className="size-4" />
                <span className="sr-only">Check serviceability</span>
              </Button>
            </div>
            <FieldError message={fieldErrors.postalCode} />
            {locationStatus === "not-serviceable" ? (
              <p className="text-sm text-destructive">
                We&apos;re not delivering to that area yet. You can still choose an
                outlet manually for pickup.
              </p>
            ) : null}
          </form>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => setShowManualList((value) => !value)}
          >
            {showManualList ? "Hide outlet list" : "Choose manually for pickup"}
          </Button>
        </div>

        {showManualList ? (
          <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
            {outletsQuery.isLoading ? (
              <OutletListSkeleton />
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

function getLocationStatusMessage(status: LocationStatus, market: "UK" | "IN") {
  const postalLabel = market === "IN" ? "pincode" : "postcode";

  switch (status) {
    case "locating":
      return "Checking your location for a serviceable outlet...";
    case "denied":
      return `Location access was denied. Enter your ${postalLabel} instead.`;
    case "unsupported":
      return `Your browser cannot share location. Enter your ${postalLabel} instead.`;
    case "unavailable":
      return `We couldn't read your location. Enter your ${postalLabel} instead.`;
    case "not-serviceable":
      return "We don't deliver to this area yet.";
    case "error":
      return `We couldn't check serviceability. Enter your ${postalLabel} or choose manually.`;
    case "idle":
    default:
      return "Allow location access so we can select the best outlet automatically.";
  }
}
