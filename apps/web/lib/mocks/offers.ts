/**
 * Home offers showcased on the public landing page. Lives in mocks until a
 * real offers API is wired; components consume this list and render one of the
 * visual templates declared via `variant`.
 */

export type HomeOfferVariant = "ramadan" | "bogo-red" | "bogo-purple";

export type HomeOffer = {
  key: string;
  variant: HomeOfferVariant;
  brandName: string;
  /** Small badge text shown on the card (e.g. "SPECIAL", "KEBABS"). */
  tagline: string;
  /** Headline on the card. */
  headline: string;
  /** CTA target. */
  href: string;
};

export const MOCK_HOME_OFFERS: HomeOffer[] = [
  {
    key: "ramadan",
    variant: "ramadan",
    brandName: "Makhani Darbar",
    tagline: "Ramadan Specials",
    headline: "Kebabs, Rich Gravies & More.",
    href: "/search",
  },
  {
    key: "oven-story-bogo",
    variant: "bogo-red",
    brandName: "Oven Story",
    tagline: "Buy 1 Get 1",
    headline: "All Day, Everyday",
    href: "/search",
  },
  {
    key: "faasos-bogo",
    variant: "bogo-purple",
    brandName: "Faasos",
    tagline: "Buy 1 Get 1",
    headline: "All Day, Everyday",
    href: "/search",
  },
];
