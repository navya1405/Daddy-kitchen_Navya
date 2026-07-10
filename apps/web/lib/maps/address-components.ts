import type { Market } from "@repo/shared";

export type MapCoords = { lat: number; lng: number };

/** Address fields we can autofill from a Google place / reverse geocode. */
export type ParsedMapAddress = {
  line1?: string;
  locality?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  /** ISO 3166-1 alpha-2 country code (e.g. GB, IN). */
  country?: string;
  formattedAddress?: string;
};

/**
 * Browser-side Google Maps key. Referenced as a static `process.env.NEXT_PUBLIC_*`
 * member expression so Next.js inlines it into the client bundle.
 */
export function getGoogleMapsBrowserKey(): string | undefined {
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY;
  return key && key.trim().length > 0 ? key : undefined;
}

export type MapLocale = {
  /** Unicode region code used to bias the Maps JS API. */
  region: string;
  /** BCP-47 language for map labels and geocoder responses. */
  language: string;
  /** Lowercase 2-letter code for Places autocomplete region restriction. */
  regionCode: string;
  /** Sensible map center when we have no pin yet. */
  defaultCenter: MapCoords;
  defaultZoom: number;
};

/** Map/geocoding locale + defaults per market. */
export function mapLocaleForMarket(market: Market): MapLocale {
  if (market === "IN") {
    return {
      region: "IN",
      language: "en-IN",
      regionCode: "in",
      defaultCenter: { lat: 20.5937, lng: 78.9629 },
      defaultZoom: 4,
    };
  }
  return {
    region: "GB",
    language: "en-GB",
    regionCode: "gb",
    defaultCenter: { lat: 54.0, lng: -2.5 },
    defaultZoom: 5,
  };
}

type NormalizedComponent = {
  longText: string;
  shortText: string;
  types: readonly string[];
};

function normalizeComponent(
  component:
    | google.maps.GeocoderAddressComponent
    | google.maps.places.AddressComponent,
): NormalizedComponent {
  if ("longText" in component) {
    return {
      longText: component.longText ?? "",
      shortText: component.shortText ?? "",
      types: component.types,
    };
  }
  return {
    longText: component.long_name,
    shortText: component.short_name,
    types: component.types,
  };
}

/**
 * Map Google `address_components` (reverse geocode) or Place `addressComponents`
 * (Places New) onto the app's address fields. Kept market-agnostic with UK/IN
 * fallbacks: UK cities usually come from `postal_town`, IN from `locality`.
 */
export function parseGoogleAddressComponents(
  components: ReadonlyArray<
    google.maps.GeocoderAddressComponent | google.maps.places.AddressComponent
  >,
): ParsedMapAddress {
  const normalized = components.map(normalizeComponent);
  const pick = (type: string): string | undefined =>
    normalized.find((entry) => entry.types.includes(type))?.longText || undefined;
  const pickShort = (type: string): string | undefined =>
    normalized.find((entry) => entry.types.includes(type))?.shortText ||
    undefined;

  const street = [pick("street_number"), pick("route")]
    .filter(Boolean)
    .join(" ")
    .trim();
  const line1 = street || pick("premise") || pick("subpremise") || undefined;

  const locality =
    pick("sublocality_level_1") ||
    pick("sublocality") ||
    pick("neighborhood") ||
    undefined;

  const city =
    pick("postal_town") ||
    pick("locality") ||
    pick("administrative_area_level_2") ||
    undefined;

  return {
    line1,
    locality,
    city,
    region: pick("administrative_area_level_1"),
    postalCode: pick("postal_code"),
    country: pickShort("country"),
  };
}
