"use client";

import { Map, Marker } from "@vis.gl/react-google-maps";

import { cn } from "@/lib/utils";

type StaticDestinationMapProps = {
  lat: number;
  lng: number;
  className?: string;
};

/**
 * Read-only mini map showing a single destination pin (e.g. the delivery drop).
 * Non-interactive — the driver still uses the "Navigate" deep-link to open their
 * own maps app. Requires a <MapsProvider>.
 */
export function StaticDestinationMap({
  lat,
  lng,
  className,
}: StaticDestinationMapProps) {
  const position = { lat, lng };
  return (
    <div
      className={cn(
        "h-40 w-full overflow-hidden rounded-xl border border-border",
        className,
      )}
    >
      <Map
        defaultCenter={position}
        defaultZoom={16}
        gestureHandling="none"
        disableDefaultUI
        clickableIcons={false}
        className="h-full w-full"
      >
        <Marker position={position} />
      </Map>
    </div>
  );
}
