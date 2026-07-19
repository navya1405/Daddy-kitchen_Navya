"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  Store,
} from "lucide-react";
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
import {
  MapsProvider,
  hasGoogleMapsBrowserKey,
} from "@/components/maps/maps-provider";
import { LocationMapPicker } from "@/components/maps/location-map-picker";
import type { MapCoords, ParsedMapAddress } from "@/lib/maps/address-components";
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
  const mapsEnabled = hasGoogleMapsBrowserKey();
  const [locationAttempted, setLocationAttempted] = useState(false);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>("idle");
  const [postalCode, setPostalCode] = useState("");
  const [view, setView] = useState<"finder" | "outlets">("finder");
  const [coords, setCoords] = useState<MapCoords | null>(null);
  const [serviceableOutlet, setServiceableOutlet] = useState<{
    code: string;
    name: string | null;
  } | null>(null);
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

  /**
   * Runs a serviceability check. When the map is enabled we surface the result
   * for an explicit confirm step (so the user can refine the pin); otherwise we
   * keep the original fast path of auto-selecting the matched outlet.
   */
  const runServiceability = useCallback(
    async (
      input: {
        latitude?: number;
        longitude?: number;
        postalCode?: string;
      },
      { autoPick }: { autoPick: boolean },
    ) => {
      try {
        const result = await serviceability.mutateAsync(input);
        if (result.serviceable && result.outlet?.code) {
          if (autoPick) {
            handlePick(result.outlet.code, { name: result.outlet.name });
            return;
          }
          setServiceableOutlet({
            code: result.outlet.code,
            name: result.outlet.name,
          });
          setLocationStatus("idle");
          return;
        }
        setServiceableOutlet(null);
        setLocationStatus("not-serviceable");
      } catch {
        setLocationStatus("error");
      }
    },
    [handlePick, serviceability],
  );

  const requestGeolocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationStatus("unsupported");
      return;
    }

    setLocationStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        if (mapsEnabled) setCoords(nextCoords);
        void runServiceability(
          { latitude: nextCoords.lat, longitude: nextCoords.lng },
          { autoPick: !mapsEnabled },
        );
      },
      (error) => {
        setLocationStatus(
          error.code === error.PERMISSION_DENIED ? "denied" : "unavailable",
        );
      },
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 10_000 },
    );
  }, [mapsEnabled, runServiceability]);

  useEffect(() => {
    if (!open || locationAttempted) return;
    setLocationAttempted(true);
    requestGeolocation();
  }, [locationAttempted, open, requestGeolocation]);

  // Always reopen on the finder step, never mid-way into the outlet list.
  useEffect(() => {
    if (!open) setView("finder");
  }, [open]);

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

    await runServiceability(
      { postalCode: trimmedPostalCode },
      { autoPick: !mapsEnabled },
    );
  }

  const handleMapChange = useCallback(
    (nextCoords: MapCoords, address: ParsedMapAddress | null) => {
      setCoords(nextCoords);
      if (address?.postalCode) {
        setPostalCode(formatPostalCodeInput(address.postalCode, runtime.market));
      }
      void runServiceability(
        {
          latitude: nextCoords.lat,
          longitude: nextCoords.lng,
          postalCode: address?.postalCode,
        },
        { autoPick: false },
      );
    },
    [runServiceability, runtime.market],
  );

  const postalLabel = runtime.market === "IN" ? "pincode" : "postcode";
  const isLocating = locationStatus === "locating";
  const isCheckingPostalCode = serviceability.isPending && !isLocating;
  const statusMessage = getLocationStatusMessage(locationStatus, runtime.market);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {view === "outlets" ? (
          <div className="flex min-h-0 flex-col">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setView("finder")}
                  aria-label="Back"
                  className="-ml-1 grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <ArrowLeft className="size-4" />
                </button>
                <Store className="size-4 text-primary" />
                Choose an outlet
              </DialogTitle>
              <DialogDescription>
                Pick an outlet to order for collection.
              </DialogDescription>
            </DialogHeader>

            <div className="mt-4 flex max-h-[60vh] min-h-0 flex-col gap-2 overflow-y-auto pr-1">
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
                outletsQuery.data.map((outlet) => {
                  const coverage = describeOutletCoverage(
                    outlet,
                    runtime.market,
                  );
                  return (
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
                      {coverage ? (
                        <span className="mt-1 text-[0.6875rem] leading-4 text-muted-foreground/80">
                          {coverage}
                        </span>
                      ) : null}
                    </button>
                  );
                })
              ) : (
                <p className="py-4 text-sm text-muted-foreground">
                  No outlets available right now.
                </p>
              )}
            </div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MapPin className="size-4 text-primary" />
                Find your nearest outlet
              </DialogTitle>
              <DialogDescription>
                Share your location or enter your {postalLabel}
                {", "}and we&apos;ll match you with the right outlet.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5">
              {mapsEnabled ? (
                <MapsProvider>
                  <div className="space-y-3">
                    <div className="relative">
                      <LocationMapPicker
                        value={coords}
                        onChange={handleMapChange}
                        showCurrentLocationButton={false}
                      />
                      <button
                        type="button"
                        onClick={requestGeolocation}
                        disabled={isLocating}
                        className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-card/95 px-3 py-1.5 text-xs font-semibold text-foreground shadow-md ring-1 ring-border backdrop-blur transition hover:bg-card disabled:opacity-70"
                      >
                        {isLocating ? (
                          <Loader2 className="size-3.5 animate-spin text-primary" />
                        ) : (
                          <LocateFixed className="size-3.5 text-primary" />
                        )}
                        {isLocating ? "Locating…" : "Use my location"}
                      </button>
                    </div>

                    {locationStatus === "denied" ||
                    locationStatus === "unavailable" ||
                    locationStatus === "unsupported" ||
                    locationStatus === "error" ? (
                      <p className="text-xs leading-5 text-muted-foreground">
                        {statusMessage}
                      </p>
                    ) : null}

                    {serviceableOutlet ? (
                      <div className="space-y-3 rounded-xl border border-primary/40 bg-primary/5 p-4">
                        <p className="text-sm leading-6 text-foreground">
                          Good news — we deliver here from{" "}
                          <span className="font-semibold">
                            {serviceableOutlet.name ?? "your nearest outlet"}
                          </span>
                          .
                        </p>
                        <Button
                          type="button"
                          className="w-full"
                          onClick={() =>
                            handlePick(serviceableOutlet.code, {
                              name: serviceableOutlet.name,
                            })
                          }
                        >
                          Deliver to this location
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </MapsProvider>
              ) : locationStatus === "denied" ||
                locationStatus === "unavailable" ||
                locationStatus === "unsupported" ||
                locationStatus === "error" ? (
                <p className="text-xs leading-5 text-muted-foreground">
                  {statusMessage}
                </p>
              ) : null}

              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                  or
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>

              <form className="space-y-2" onSubmit={handlePostalCodeSubmit}>
                <label
                  htmlFor="outlet-postal-code"
                  className="text-sm font-medium text-foreground"
                >
                  Enter your {postalLabel}
                </label>
                <div className="flex gap-2">
                  <Input
                    id="outlet-postal-code"
                    value={postalCode}
                    onChange={(event) => {
                      setPostalCode(
                        formatPostalCodeInput(
                          event.target.value,
                          runtime.market,
                        ),
                      );
                      setFieldErrors((prev) =>
                        clearFieldError(prev, "postalCode"),
                      );
                    }}
                    placeholder={runtime.market === "IN" ? "560001" : "SW1A 1AA"}
                    autoComplete="postal-code"
                    maxLength={FIELD_LIMITS.postalCode}
                    aria-invalid={Boolean(fieldErrors.postalCode)}
                    className={fieldErrorInputClass(
                      Boolean(fieldErrors.postalCode),
                    )}
                  />
                  <Button type="submit" disabled={isCheckingPostalCode}>
                    {isCheckingPostalCode ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Search className="size-4" />
                    )}
                    <span className="sr-only">Check availability</span>
                  </Button>
                </div>
                <FieldError message={fieldErrors.postalCode} />
                {locationStatus === "not-serviceable" ? (
                  <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/50 p-3">
                    <Store className="mt-0.5 size-4 shrink-0 text-primary" />
                    <p className="text-sm leading-5 text-muted-foreground">
                      We don&apos;t deliver to this area just yet — but you can
                      still order for collection. Choose an outlet below.
                    </p>
                  </div>
                ) : null}
              </form>

              <div className="border-t border-border pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-muted-foreground hover:text-foreground"
                  onClick={() => setView("outlets")}
                >
                  <Store className="size-4" />
                  Choose an outlet manually
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Subtle, informative coverage hint for the manual outlet list. Prefers the
 * explicit postal-code delivery zones; falls back to a delivery radius when the
 * outlet is served by radius/polygon zones instead. Returns null when there's
 * nothing meaningful to show. Delivery address is validated again at checkout,
 * so this is guidance only.
 */
function describeOutletCoverage(
  outlet: PublicOutletMetadataDto,
  market: "UK" | "IN",
): string | null {
  const postalCodes = Array.from(
    new Set(
      outlet.deliveryZones
        .filter((zone) => zone.type === "postal_code")
        .map((zone) => zone.code.trim())
        .filter(Boolean),
    ),
  );

  if (postalCodes.length > 0) {
    const label = market === "IN" ? "pincodes" : "postcodes";
    const shown = postalCodes.slice(0, 3).join(", ");
    const remaining = postalCodes.length - 3;
    return remaining > 0
      ? `Delivers to ${label} ${shown} +${remaining} more`
      : `Delivers to ${label} ${shown}`;
  }

  const radiusZone = outlet.deliveryZones.find(
    (zone) => zone.type === "radius" && zone.radiusKm != null,
  );
  const radiusKm = radiusZone?.radiusKm ?? outlet.defaultDeliveryRadiusKm;
  if (typeof radiusKm === "number" && radiusKm > 0) {
    const rounded = radiusKm % 1 === 0 ? radiusKm : Number(radiusKm.toFixed(1));
    return `Delivers within ${rounded} km`;
  }

  return null;
}

function getLocationStatusMessage(status: LocationStatus, market: "UK" | "IN") {
  const postalLabel = market === "IN" ? "pincode" : "postcode";

  switch (status) {
    case "locating":
      return "Finding the outlets closest to you…";
    case "denied":
      return `Location access is turned off. Enter your ${postalLabel} below instead.`;
    case "unsupported":
      return `Your browser can't share location. Enter your ${postalLabel} below instead.`;
    case "unavailable":
      return `We couldn't pinpoint your location. Enter your ${postalLabel} below instead.`;
    case "not-serviceable":
      return "We're not in your area yet. Try another location or order for pickup.";
    case "error":
      return `Something went wrong. Enter your ${postalLabel} below or pick an outlet for pickup.`;
    case "idle":
    default:
      return "Tap to detect your location and match you with the nearest outlet.";
  }
}
