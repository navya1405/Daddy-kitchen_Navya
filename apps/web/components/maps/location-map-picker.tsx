"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { LocateFixed } from "lucide-react";
import {
  Map,
  Marker,
  useMapsLibrary,
  type MapCameraChangedEvent,
  type MapMouseEvent,
} from "@vis.gl/react-google-maps";

import { Button } from "@/components/ui/button";
import { useRuntime } from "@/providers/runtime-provider";
import {
  mapLocaleForMarket,
  parseGoogleAddressComponents,
  type MapCoords,
  type ParsedMapAddress,
} from "@/lib/maps/address-components";
import { cn } from "@/lib/utils";

type LocationMapPickerProps = {
  value: MapCoords | null;
  /** Fired when the pin moves; `address` is the reverse-geocode result if available. */
  onChange: (coords: MapCoords, address: ParsedMapAddress | null) => void;
  className?: string;
  /** Show the "Use my current location" button (default true). */
  showCurrentLocationButton?: boolean;
};

/**
 * Interactive map with a single draggable pin. Clicking the map or dragging the
 * pin updates the location and reverse-geocodes it so callers can autofill
 * address fields. Must be rendered inside a <MapsProvider>.
 */
export function LocationMapPicker({
  value,
  onChange,
  className,
  showCurrentLocationButton = true,
}: LocationMapPickerProps) {
  const runtime = useRuntime();
  const locale = useMemo(
    () => mapLocaleForMarket(runtime.market),
    [runtime.market],
  );

  const geocodingLib = useMapsLibrary("geocoding");
  const geocoder = useMemo(
    () => (geocodingLib ? new geocodingLib.Geocoder() : null),
    [geocodingLib],
  );

  const [camera, setCamera] = useState<{ center: MapCoords; zoom: number }>(
    () => ({
      center: value ?? locale.defaultCenter,
      zoom: value ? 16 : locale.defaultZoom,
    }),
  );
  const [locating, setLocating] = useState(false);

  // Recenter when the pin is set externally (e.g. autocomplete selection).
  useEffect(() => {
    if (!value) return;
    setCamera((current) => ({
      center: value,
      zoom: Math.max(current.zoom, 16),
    }));
  }, [value?.lat, value?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const reverseGeocode = useCallback(
    async (coords: MapCoords): Promise<ParsedMapAddress | null> => {
      if (!geocoder) return null;
      try {
        const { results } = await geocoder.geocode({ location: coords });
        const best = results[0];
        if (!best) return null;
        return {
          ...parseGoogleAddressComponents(best.address_components),
          formattedAddress: best.formatted_address,
        };
      } catch {
        return null;
      }
    },
    [geocoder],
  );

  const commit = useCallback(
    async (coords: MapCoords) => {
      setCamera((current) => ({
        center: coords,
        zoom: Math.max(current.zoom, 16),
      }));
      const address = await reverseGeocode(coords);
      onChange(coords, address);
    },
    [onChange, reverseGeocode],
  );

  const handleMapClick = useCallback(
    (event: MapMouseEvent) => {
      const latLng = event.detail.latLng;
      if (!latLng) return;
      void commit({ lat: latLng.lat, lng: latLng.lng });
    },
    [commit],
  );

  const handleDragEnd = useCallback(
    (event: google.maps.MapMouseEvent) => {
      const latLng = event.latLng;
      if (!latLng) return;
      void commit({ lat: latLng.lat(), lng: latLng.lng() });
    },
    [commit],
  );

  const handleUseCurrentLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        void commit({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      () => setLocating(false),
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 10_000 },
    );
  }, [commit]);

  return (
    <div className={cn("space-y-2", className)}>
      <div className="relative h-56 w-full overflow-hidden rounded-xl border border-border">
        <Map
          center={camera.center}
          zoom={camera.zoom}
          onCameraChanged={(event: MapCameraChangedEvent) =>
            setCamera({
              center: event.detail.center,
              zoom: event.detail.zoom,
            })
          }
          onClick={handleMapClick}
          gestureHandling="greedy"
          disableDefaultUI
          zoomControl
          clickableIcons={false}
          className="h-full w-full"
        >
          {value ? (
            <Marker
              position={value}
              draggable
              onDragEnd={handleDragEnd}
            />
          ) : null}
        </Map>
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {value
            ? "Drag the pin or tap the map to fine-tune your exact location."
            : "Tap the map or use your location to drop a delivery pin."}
        </p>
        {showCurrentLocationButton ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleUseCurrentLocation}
            disabled={locating}
          >
            <LocateFixed className="size-4" />
            {locating ? "Locating..." : "Use my location"}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
