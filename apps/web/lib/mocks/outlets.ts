import type { PublicOutletMetadataDto } from "@repo/shared";

import type { MarketCode } from "@/lib/mocks/markets";

/**
 * Fallback outlets used when the metadata API has no outlets for the current
 * market or is unreachable. Shape matches the real API DTO so the rest of the
 * app is unaware it is consuming mocks.
 */
export const MOCK_FALLBACK_OUTLETS_BY_MARKET: Record<
  MarketCode,
  PublicOutletMetadataDto[]
> = {
  UK: [
    {
      id: "11111111-1111-4111-8111-111111111111",
      code: "london-central",
      name: "London Central",
      market: "UK",
      city: "London",
      address: "14 Soho Square, London",
      postalCode: "W1D 3QG",
      timezone: "Europe/London",
      latitude: null,
      longitude: null,
      defaultDeliveryRadiusKm: 5,
      operatingHours: null,
      deliveryZones: [],
    },
  ],
  IN: [
    {
      id: "22222222-2222-4222-8222-222222222222",
      code: "kochi-central",
      name: "Kochi Central",
      market: "IN",
      city: "Kochi",
      address: "MG Road, Kochi",
      postalCode: "682011",
      timezone: "Asia/Kolkata",
      latitude: null,
      longitude: null,
      defaultDeliveryRadiusKm: 5,
      operatingHours: null,
      deliveryZones: [],
    },
  ],
};
