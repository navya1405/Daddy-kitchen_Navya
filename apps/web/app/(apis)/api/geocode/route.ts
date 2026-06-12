import { NextResponse } from "next/server";

import { getRequestRuntimeConfig } from "@/lib/runtime";

const MAX_QUERY_LEN = 450;
const USER_AGENT =
  process.env.NOMINATIM_USER_AGENT?.trim() ||
  "primetime-web/1.0 (contact: hello@primetime.invalid)";

type GeocodeBody = {
  /** Full search string assembled by the client; optional when `parts` is set. */
  query?: string;
  /** Structured parts; combined with commas if `query` is omitted. */
  parts?: {
    line1?: string;
    line2?: string;
    city?: string;
    region?: string;
    postalCode?: string;
  };
};

function buildQueryFromParts(parts: GeocodeBody["parts"]): string {
  if (!parts) return "";
  const segments = [
    parts.line1,
    parts.line2,
    parts.city,
    parts.region,
    parts.postalCode,
  ]
    .map((s) => s?.trim())
    .filter((s): s is string => Boolean(s));
  return segments.join(", ");
}

export async function POST(req: Request) {
  let body: GeocodeBody;
  try {
    body = (await req.json()) as GeocodeBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const fromParts = buildQueryFromParts(body.parts);
  const raw = (body.query?.trim() || fromParts).trim();
  if (raw.length < 4) {
    return NextResponse.json(
      { error: "Please enter a bit more detail so we can find your address." },
      { status: 400 },
    );
  }
  if (raw.length > MAX_QUERY_LEN) {
    return NextResponse.json(
      { error: "Address is too long." },
      { status: 400 },
    );
  }

  const runtime = await getRequestRuntimeConfig();
  const countryCode = runtime.market.market === "UK" ? "gb" : "in";

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("q", raw);
  url.searchParams.set("countrycodes", countryCode);

  let upstream: Response;
  try {
    upstream = await fetch(url.toString(), {
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
      },
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Could not reach the address lookup service. Try again in a moment.",
      },
      { status: 502 },
    );
  }

  if (!upstream.ok) {
    return NextResponse.json(
      { error: "Address lookup failed. Please try again." },
      { status: 502 },
    );
  }

  const results = (await upstream.json()) as Array<{
    lat?: string;
    lon?: string;
  }>;

  const hit = results[0];
  const lat = hit?.lat != null ? Number.parseFloat(hit.lat) : NaN;
  const lon = hit?.lon != null ? Number.parseFloat(hit.lon) : NaN;

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return NextResponse.json(
      {
        error:
          "We could not find that address. Check the fields and try again.",
      },
      { status: 404 },
    );
  }

  return NextResponse.json({
    data: {
      latitude: lat,
      longitude: lon,
      displayQuery: raw,
    },
  });
}
