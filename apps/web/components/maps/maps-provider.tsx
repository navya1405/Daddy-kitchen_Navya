"use client";

import type { ReactNode } from "react";
import { APIProvider } from "@vis.gl/react-google-maps";

import { useRuntime } from "@/providers/runtime-provider";
import {
  getGoogleMapsBrowserKey,
  mapLocaleForMarket,
} from "@/lib/maps/address-components";

type MapsProviderProps = {
  children: ReactNode;
  /** Rendered instead of the map when no browser key is configured. */
  fallback?: ReactNode;
};

/**
 * Loads the Google Maps JS API (places + geocoding) for its subtree, biased to
 * the current market. When no browser key is set (e.g. local dev without a key)
 * it renders `fallback` so the surrounding text-based flow keeps working.
 */
export function MapsProvider({ children, fallback = null }: MapsProviderProps) {
  const runtime = useRuntime();
  const apiKey = getGoogleMapsBrowserKey();

  if (!apiKey) {
    return <>{fallback}</>;
  }

  const { region, language } = mapLocaleForMarket(runtime.market);

  return (
    <APIProvider
      apiKey={apiKey}
      region={region}
      language={language}
      libraries={["places", "geocoding"]}
    >
      {children}
    </APIProvider>
  );
}

/** True when a Google Maps browser key is configured (map UI can render). */
export function hasGoogleMapsBrowserKey(): boolean {
  return Boolean(getGoogleMapsBrowserKey());
}
