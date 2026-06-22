import type { LucideIcon } from "lucide-react";
import { Cake, Coffee, GlassWater, Sparkles } from "lucide-react";

import type { PublicQuickMode } from "@/lib/public-quick-mode";

export type HomeHeroLayout = "delivery" | "pre-order" | "take-away";

export type HomePromoTile = {
  title: string;
  offer: string;
  icon: LucideIcon;
  imageUrl?: string;
};

export type HomeFulfillmentChrome = {
  searchPlaceholder: string;
  searchBadge: string;
  eyebrow: string;
  headline: string;
  chip: string;
  ctaLabel: string;
  layout: HomeHeroLayout;
  featured: { title: string; sub: string; tag: string; imageUrl?: string };
  tiles: HomePromoTile[];
};

export const HOME_FULFILLMENT: Record<PublicQuickMode, HomeFulfillmentChrome> =
  {
    delivery: {
      searchPlaceholder: "Search",
      searchBadge: "Go",
      eyebrow: "Daddy's Kitchen",
      headline: "Summer specials",
      chip: "Limited time",
      ctaLabel: "Order now",
      layout: "delivery",
      featured: {
        title: "Crowd favourites",
        sub: "Curated combos & bestsellers",
        tag: "From ₹299",
      },
      tiles: [
        {
          title: "Thalis & meals",
          offer: "Up to 40% off",
          icon: Sparkles,
        },
        {
          title: "Small bites",
          offer: "Up to 50% off",
          icon: Coffee,
        },
        {
          title: "Sweet treats",
          offer: "Up to 35% off",
          icon: Cake,
        },
        {
          title: "Drinks & add-ons",
          offer: "Up to 45% off",
          icon: GlassWater,
        },
      ],
    },
    // Pre-order has its own dedicated hero (see PreorderHero); these fields are
    // kept only to satisfy the per-mode record type and are not rendered.
    "pre-order": {
      searchPlaceholder: "Search",
      searchBadge: "Go",
      eyebrow: "Your prep window",
      headline: "Plan ahead",
      chip: "Cook-to-order",
      ctaLabel: "Pick slot",
      layout: "pre-order",
      featured: { title: "", sub: "", tag: "" },
      tiles: [],
    },
    "take-away": {
      searchPlaceholder: "Search",
      searchBadge: "Go",
      eyebrow: "Order & collect",
      headline: "Take Away",
      chip: "Pack & go",
      ctaLabel: "Browse kitchens",
      layout: "take-away",
      featured: {
        title: "",
        sub: "Order ahead, skip the queue, and collect hot from the counter.",
        tag: "",
      },
      tiles: [],
    },
  };
