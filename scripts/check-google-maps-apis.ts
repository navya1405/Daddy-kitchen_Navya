type CheckResult = {
  name: string;
  ok: boolean;
  status?: number;
  message: string;
};

type PlacesAutocompleteCheckResult = CheckResult & {
  placeId?: string;
};

const browserKey =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY ||
  process.env.GOOGLE_MAPS_BROWSER_KEY ||
  process.env.GOOGLE_MAPS_API_KEY;
// Prefer a dedicated server key, but fall back to the browser key so a
// single-key setup can still run the full check. Note: a referrer-restricted
// key will fail the server-side Geocoding/Places calls below — that's a real
// signal you need an IP-restricted server key for backend use.
const serverKey =
  process.env.GOOGLE_MAPS_SERVER_KEY ||
  process.env.GOOGLE_MAPS_API_KEY ||
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY ||
  process.env.GOOGLE_MAPS_BROWSER_KEY;
const httpReferer = process.env.GOOGLE_MAPS_HTTP_REFERER;

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

async function main() {
  if (!browserKey && !serverKey) {
    throw new Error(
      "Set GOOGLE_MAPS_API_KEY, or set NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY and GOOGLE_MAPS_SERVER_KEY.",
    );
  }

  const initialResults = await Promise.all([
    checkMapsJavaScriptApi(requireKey(browserKey, "browser")),
    checkGeocodingApi(requireKey(serverKey, "server")),
    checkReverseGeocodingApi(requireKey(serverKey, "server")),
  ]);
  const autocompleteResult = await checkPlacesAutocompleteNew(
    requireKey(serverKey, "server"),
  );
  const detailsResult = autocompleteResult.placeId
    ? await checkPlaceDetailsNew(
        requireKey(serverKey, "server"),
        autocompleteResult.placeId,
      )
    : {
        name: "Places API (New) Details",
        ok: false,
        message: "skipped because autocomplete did not return a place id",
      };
  const results = [...initialResults, autocompleteResult, detailsResult];

  console.log("Google Maps API availability check\n");

  for (const result of results) {
    const marker = result.ok ? "PASS" : "FAIL";
    const status = result.status ? ` (${result.status})` : "";
    console.log(`${marker} ${result.name}${status}: ${result.message}`);
  }

  const referrerBlocked = results.some((result) =>
    /referer restrictions|referer <empty>|UrlAuthenticationCommonError/i.test(
      result.message,
    ),
  );
  const usingBrowserKeyForServer =
    !process.env.GOOGLE_MAPS_SERVER_KEY &&
    !process.env.GOOGLE_MAPS_API_KEY &&
    Boolean(
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY ||
        process.env.GOOGLE_MAPS_BROWSER_KEY,
    );

  if (referrerBlocked && usingBrowserKeyForServer) {
    console.log(
      "\nNote: your key is HTTP-referrer-restricted (correct for a browser key).",
    );
    console.log(
      "This server-side script cannot validate it — Google blocks referrer-restricted",
    );
    console.log(
      "keys from no-referer requests. The app uses this key client-side, where it will",
    );
    console.log(
      "work. To make this script pass, set a separate GOOGLE_MAPS_SERVER_KEY (IP- or",
    );
    console.log(
      "unrestricted), or verify Maps JS / Places / Geocoding directly in the browser.",
    );
  }

  if (results.some((result) => !result.ok)) {
    process.exitCode = 1;
  }
}

async function checkMapsJavaScriptApi(apiKey: string): Promise<CheckResult> {
  const url = new URL("https://maps.googleapis.com/maps/api/js");
  url.searchParams.set("key", apiKey);
  url.searchParams.set("libraries", "places");
  url.searchParams.set("v", "weekly");

  const response = await fetch(url, {
    headers: httpReferer ? { Referer: httpReferer } : undefined,
  });
  const body = await response.text();

  if (!response.ok) {
    return failure("Maps JavaScript API", response.status, body);
  }

  const error = readMapsJsError(body);
  if (error) {
    return {
      name: "Maps JavaScript API",
      ok: false,
      status: response.status,
      message: error,
    };
  }

  return {
    name: "Maps JavaScript API",
    ok: true,
    status: response.status,
    message: "maps script loaded with places library",
  };
}

async function checkGeocodingApi(apiKey: string): Promise<CheckResult> {
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("key", apiKey);
  url.searchParams.set("address", "10 Downing Street, London SW1A 2AA, UK");
  url.searchParams.set("region", "uk");

  const response = await fetch(url);
  const body = (await response.json()) as GoogleStatusResponse;

  return googleJsonResult("Geocoding API", response.status, body);
}

async function checkReverseGeocodingApi(apiKey: string): Promise<CheckResult> {
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("key", apiKey);
  url.searchParams.set("latlng", "51.5033635,-0.1276248");

  const response = await fetch(url);
  const body = (await response.json()) as GoogleStatusResponse;

  return googleJsonResult("Reverse Geocoding API", response.status, body);
}

async function checkPlacesAutocompleteNew(
  apiKey: string,
): Promise<PlacesAutocompleteCheckResult> {
  const response = await fetch(
    "https://places.googleapis.com/v1/places:autocomplete",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
      },
      body: JSON.stringify({
        input: "10 Downing Street",
        includedRegionCodes: ["gb"],
      }),
    },
  );
  const body = (await response.json()) as PlacesAutocompleteResponse;

  if (!response.ok) {
    return placesFailure("Places API (New) Autocomplete", response.status, body);
  }

  const placeId = body.suggestions?.[0]?.placePrediction?.placeId;
  if (!placeId) {
    return {
      name: "Places API (New) Autocomplete",
      ok: false,
      status: response.status,
      message: "request succeeded but no place prediction was returned",
    };
  }

  return {
    name: "Places API (New) Autocomplete",
    ok: true,
    status: response.status,
    message: `autocomplete returned place id ${placeId}`,
    placeId,
  };
}

async function checkPlaceDetailsNew(
  apiKey: string,
  placeId: string,
): Promise<CheckResult> {
  const response = await fetch(
    `https://places.googleapis.com/v1/places/${placeId}`,
    {
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "id,formattedAddress,location",
      },
    },
  );
  const body = (await response.json()) as PlacesDetailsResponse;

  if (!response.ok) {
    return placesFailure("Places API (New) Details", response.status, body);
  }

  if (!body.location?.latitude || !body.location.longitude) {
    return {
      name: "Places API (New) Details",
      ok: false,
      status: response.status,
      message: "request succeeded but location was not returned",
    };
  }

  return {
    name: "Places API (New) Details",
    ok: true,
    status: response.status,
    message: `details returned ${body.formattedAddress ?? body.id}`,
  };
}

function requireKey(value: string | undefined, label: string): string {
  if (!value) {
    throw new Error(`Missing ${label} key.`);
  }

  return value;
}

function googleJsonResult(
  name: string,
  httpStatus: number,
  body: GoogleStatusResponse,
): CheckResult {
  if (body.status === "OK") {
    return {
      name,
      ok: true,
      status: httpStatus,
      message: `returned ${body.results?.length ?? 0} result(s)`,
    };
  }

  return {
    name,
    ok: false,
    status: httpStatus,
    message: body.error_message || body.status || "unknown Google API error",
  };
}

function failure(name: string, httpStatus: number, body: string): CheckResult {
  return {
    name,
    ok: false,
    status: httpStatus,
    message: body.slice(0, 300).replace(/\s+/g, " ").trim(),
  };
}

function placesFailure(
  name: string,
  httpStatus: number,
  body: PlacesErrorResponse,
): CheckResult {
  return {
    name,
    ok: false,
    status: httpStatus,
    message:
      body.error?.message ||
      body.error?.status ||
      JSON.stringify(body).slice(0, 300),
  };
}

function readMapsJsError(body: string): string | null {
  // A referrer-restricted browser key returns this when fetched server-side
  // without a matching Referer — usually a false negative, not a real problem.
  if (body.includes("UrlAuthenticationCommonError")) {
    return httpReferer
      ? "UrlAuthenticationCommonError. Confirm the Maps JavaScript API is enabled and the key permits this referrer."
      : "UrlAuthenticationCommonError. Expected for a referrer-restricted browser key checked server-side. Set GOOGLE_MAPS_HTTP_REFERER to a permitted origin (e.g. https://uk.daddyskitchen.localhost) and re-run; if it still fails, enable the Maps JavaScript API.";
  }

  const match = body.match(/Google Maps JavaScript API error: ([^\s]+)/);
  if (match?.[1]) return match[1];

  if (body.includes("ApiNotActivatedMapError")) return "ApiNotActivatedMapError";
  if (body.includes("InvalidKeyMapError")) return "InvalidKeyMapError";
  if (body.includes("RefererNotAllowedMapError")) {
    return "RefererNotAllowedMapError. Set GOOGLE_MAPS_HTTP_REFERER to a permitted origin for browser-restricted keys.";
  }
  if (body.includes("BillingNotEnabledMapError")) return "BillingNotEnabledMapError";

  return null;
}

type GoogleStatusResponse = {
  status?: string;
  error_message?: string;
  results?: unknown[];
};

type PlacesAutocompleteResponse = PlacesErrorResponse & {
  suggestions?: Array<{
    placePrediction?: {
      placeId?: string;
    };
  }>;
};

type PlacesDetailsResponse = PlacesErrorResponse & {
  id?: string;
  formattedAddress?: string;
  location?: {
    latitude?: number;
    longitude?: number;
  };
};

type PlacesErrorResponse = {
  error?: {
    message?: string;
    status?: string;
  };
};
