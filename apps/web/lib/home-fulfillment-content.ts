import type { LucideIcon } from "lucide-react";
import {
  Briefcase,
  Cake,
  CalendarClock,
  Coffee,
  Flame,
  GlassWater,
  Sparkles,
  Users,
  UtensilsCrossed,
} from "lucide-react";

import type { PublicQuickMode } from "@/lib/public-quick-mode";

export type HomeHeroLayout = "delivery" | "pre-order" | "take-away";

export type HomePromoTile = { title: string; offer: string; icon: LucideIcon; imageUrl?: string };

export type HomeFulfillmentChrome = {
  searchPlaceholder: string;
  searchBadge: string;
  eyebrow: string;
  headline: string;
  chip: string;
  footnote: string;
  ctaLabel: string;
  layout: HomeHeroLayout;
  featured: { title: string; sub: string; tag: string; imageUrl?: string };
  tiles: HomePromoTile[];
};

export const HOME_FULFILLMENT: Record<PublicQuickMode, HomeFulfillmentChrome> = {
  delivery: {
    searchPlaceholder: "Search dishes, restaurants, cuisines…",
    searchBadge: "Ultra",
    eyebrow: "Daddy's Kitchen",
    headline: "Summer specials",
    chip: "Limited time",
    footnote: "New users may qualify for extra credits. T&Cs apply.",
    ctaLabel: "Order now",
    layout: "delivery",
    featured: {
      title: "Crowd favourites",
      sub: "Curated combos & bestsellers",
      tag: "From ₹299",
      imageUrl:
        "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400&h=300&fit=crop&q=80",
    },
    tiles: [
      {
        title: "Thalis & meals",
        offer: "Up to 40% off",
        icon: Sparkles,
        imageUrl:
          "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=280&h=200&fit=crop&q=80",
      },
      {
        title: "Small bites",
        offer: "Up to 50% off",
        icon: Coffee,
        imageUrl:
          "https://images.unsplash.com/photo-1562967914-608f82629710?w=280&h=200&fit=crop&q=80",
      },
      {
        title: "Sweet treats",
        offer: "Up to 35% off",
        icon: Cake,
        imageUrl:
          "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=280&h=200&fit=crop&q=80",
      },
      {
        title: "Drinks & add-ons",
        offer: "Up to 45% off",
        icon: GlassWater,
        imageUrl:
          "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=280&h=200&fit=crop&q=80",
      },
    ],
  },
  "pre-order": {
    searchPlaceholder: "Search kitchens, slots & bulk menus…",
    searchBadge: "Slots",
    eyebrow: "Your prep window",
    headline: "Reserve the rush",
    chip: "Pre-order only",
    footnote: "Pick-up windows are estimates; kitchens confirm at checkout. T&Cs apply.",
    ctaLabel: "Reserve slot",
    layout: "pre-order",
    featured: {
      title: "Lock your slot",
      sub: "We fire the pass when you say — no queue, no guesswork.",
      tag: "Schedule today",
      imageUrl:
        "https://images.unsplash.com/photo-1596797038530-2c107229654b?w=400&h=300&fit=crop&q=80",
    },
    tiles: [
      {
        title: "Party trays",
        offer: "Feeds 8–12",
        icon: Users,
        imageUrl:
          "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=280&h=200&fit=crop&q=80",
      },
      {
        title: "Office lunch",
        offer: "Same-day cut-off",
        icon: Briefcase,
        imageUrl:
          "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=280&h=200&fit=crop&q=80",
      },
      {
        title: "Weekend boxes",
        offer: "Sat & Sun slots",
        icon: CalendarClock,
        imageUrl:
          "https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=280&h=200&fit=crop&q=80",
      },
    ],
  },
  "take-away": {
    searchPlaceholder: "Search Take Away menus & partner kitchens…",
    searchBadge: "Pickup",
    eyebrow: "Order & collect",
    headline: "Take Away",
    chip: "Pack & go",
    footnote: "Participating kitchens only; collection windows at checkout. T&Cs apply.",
    ctaLabel: "View menus",
    layout: "take-away",
    featured: {
      title: "Ready when you are",
      sub: "Boxes that travel well, mains that stay hot, and quick handoff at pickup.",
      tag: "Tonight's picks",
      imageUrl:
        "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&h=300&fit=crop&q=80",
    },
    tiles: [
      {
        title: "Sharing plates",
        offer: "For the table",
        icon: UtensilsCrossed,
        imageUrl:
          "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=280&h=200&fit=crop&q=80",
      },
      {
        title: "Grill & roast",
        offer: "Carving mains",
        icon: Flame,
        imageUrl:
          "https://images.unsplash.com/photo-1544025162-d76694265947?w=280&h=200&fit=crop&q=80",
      },
    ],
  },
};
