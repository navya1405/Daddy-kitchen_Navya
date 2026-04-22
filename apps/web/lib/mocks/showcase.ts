/** Static showcase data aligned with marketing / design reference. */
export type ShowcaseKitchen = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  rating: string;
  timeRange: string;
};

export const MOCK_SHOWCASE_KITCHENS: ShowcaseKitchen[] = [
  {
    slug: "bites",
    name: "Bites Kitchen",
    tagline: "Quick Bites & Snacks",
    description: "Burgers, pizzas & handheld favourites — fast.",
    rating: "4.6",
    timeRange: "18-25 MIN",
  },
  {
    slug: "treat",
    name: "Treat Kitchen",
    tagline: "Desserts & Sweet Cravings",
    description: "Desserts crafted for every sweet tooth.",
    rating: "4.8",
    timeRange: "15-22 MIN",
  },
  {
    slug: "diet",
    name: "Diet Kitchen",
    tagline: "Healthy & Fresh",
    description: "Lighter plates, fresh ingredients, balanced bowls.",
    rating: "4.5",
    timeRange: "16-26 MIN",
  },
  {
    slug: "bowls",
    name: "Bowls Kitchen",
    tagline: "Comfort Bowls",
    description: "Biryani pots & Asian bowls — one bowl, full flavour.",
    rating: "4.7",
    timeRange: "22-32 MIN",
  },
  {
    slug: "weekend",
    name: "Weekend Kitchen",
    tagline: "Kerala Specials",
    description: "Slow-cooked biryanis & coastal South Indian classics.",
    rating: "4.6",
    timeRange: "24-38 MIN",
  },
  {
    slug: "indian",
    name: "Indian Kitchen",
    tagline: "Authentic Indian Meals",
    description: "North Indian mains & aromatic rice — homestyle depth.",
    rating: "4.7",
    timeRange: "22-34 MIN",
  },
];
