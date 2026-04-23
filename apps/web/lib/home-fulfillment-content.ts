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

export type HomeHeroLayout = "delivery" | "pre-order" | "dine-in";

export type HomePromoTile = { title: string; offer: string; icon: LucideIcon };

export type HomeFulfillmentChrome = {
  searchPlaceholder: string;
  searchBadge: string;
  eyebrow: string;
  headline: string;
  chip: string;
  footnote: string;
  ctaLabel: string;
  layout: HomeHeroLayout;
  featured: { title: string; sub: string; tag: string };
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
    },
    tiles: [
      { title: "Thalis & meals", offer: "Up to 40% off", icon: Sparkles },
      { title: "Small bites", offer: "Up to 50% off", icon: Coffee },
      { title: "Sweet treats", offer: "Up to 35% off", icon: Cake },
      { title: "Drinks & add-ons", offer: "Up to 45% off", icon: GlassWater },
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
    },
    tiles: [
      { title: "Party trays", offer: "Feeds 8–12", icon: Users },
      { title: "Office lunch", offer: "Same-day cut-off", icon: Briefcase },
      { title: "Weekend boxes", offer: "Sat & Sun slots", icon: CalendarClock },
    ],
  },
  "dine-in": {
    searchPlaceholder: "Search dine-in menus & partner venues…",
    searchBadge: "Venues",
    eyebrow: "On premise dining",
    headline: "At the table",
    chip: "Dine in",
    footnote: "Participating kitchens only; seating subject to venue. T&Cs apply.",
    ctaLabel: "View menus",
    layout: "dine-in",
    featured: {
      title: "Chef's room energy",
      sub: "Mains that hold heat, sharing plates, and pacing for the table.",
      tag: "Tonight's picks",
    },
    tiles: [
      { title: "Sharing plates", offer: "For the table", icon: UtensilsCrossed },
      { title: "Grill & roast", offer: "Carving mains", icon: Flame },
    ],
  },
};
