/**
 * Kitchen + menu catalog used as fallback when the outlet-menu API has no
 * data or is unreachable. Prices are in minor units; currency is applied by
 * the caller from the current market.
 */

export type MockMenuItem = {
  id: string;
  name: string;
  description: string;
  priceMinor: number;
  imageUrl: string;
};

export type MockMenuCategory = {
  id: string;
  name: string;
  slug: string;
  items: MockMenuItem[];
};

export type MockKitchen = {
  id: string;
  name: string;
  slug: string;
  categories: MockMenuCategory[];
};

export const MOCK_KITCHEN_CATALOG: MockKitchen[] = [
  {
    id: "bites-kitchen",
    name: "Bites Kitchen",
    slug: "bites-kitchen",
    categories: [
      {
        id: "street-bites",
        name: "Street Bites",
        slug: "street-bites",
        items: [
          {
            id: "crispy-chicken-pops",
            name: "Crispy Chicken Pops",
            description: "Golden fried chicken bites with house spice dust.",
            priceMinor: 550,
            imageUrl:
              "https://images.unsplash.com/photo-1562967914-608f82629710?w=320&h=320&fit=crop&q=80",
          },
          {
            id: "masala-loaded-fries",
            name: "Masala Loaded Fries",
            description: "Crisp fries layered with sauces and pickled onions.",
            priceMinor: 620,
            imageUrl:
              "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=320&h=320&fit=crop&q=80",
          },
        ],
      },
      {
        id: "late-night-snacks",
        name: "Late Night Snacks",
        slug: "late-night-snacks",
        items: [
          {
            id: "smoky-popcorn-chicken",
            name: "Smoky Popcorn Chicken",
            description: "Quick comfort bites with a pepper glaze.",
            priceMinor: 590,
            imageUrl:
              "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=320&h=320&fit=crop&q=80",
          },
        ],
      },
    ],
  },
  {
    id: "bowls-kitchen",
    name: "Bowls Kitchen",
    slug: "bowls-kitchen",
    categories: [
      {
        id: "rice-bowls",
        name: "Rice Bowls",
        slug: "rice-bowls",
        items: [
          {
            id: "smoky-bbq-rice-bowl",
            name: "Smoky BBQ Rice Bowl",
            description: "Charred veg, herbed rice, and smoky barbecue dressing.",
            priceMinor: 700,
            imageUrl:
              "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=320&h=320&fit=crop&q=80",
          },
          {
            id: "peri-paneer-rice-bowl",
            name: "Peri Paneer Rice Bowl",
            description: "Paneer, peppers, and warm grain bowl seasoning.",
            priceMinor: 740,
            imageUrl:
              "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=320&h=320&fit=crop&q=80",
          },
        ],
      },
      {
        id: "noodle-bowls",
        name: "Noodle Bowls",
        slug: "noodle-bowls",
        items: [
          {
            id: "teriyaki-noodle-bowl",
            name: "Teriyaki Noodle Bowl",
            description: "Saucy noodles with crisp vegetables and sesame.",
            priceMinor: 720,
            imageUrl:
              "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=320&h=320&fit=crop&q=80",
          },
        ],
      },
    ],
  },
  {
    id: "indian-kitchen",
    name: "Indian Kitchen",
    slug: "indian-kitchen",
    categories: [
      {
        id: "curries",
        name: "Curries",
        slug: "curries",
        items: [
          {
            id: "butter-chicken-masala",
            name: "Butter Chicken Masala",
            description: "Rich tomato gravy finished with cream and fenugreek.",
            priceMinor: 760,
            imageUrl:
              "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=320&h=320&fit=crop&q=80",
          },
          {
            id: "paneer-makhani",
            name: "Paneer Makhani",
            description: "Soft paneer in a silky makhani sauce.",
            priceMinor: 690,
            imageUrl:
              "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=320&h=320&fit=crop&q=80",
          },
        ],
      },
      {
        id: "tandoor",
        name: "Tandoor",
        slug: "tandoor",
        items: [
          {
            id: "paneer-tikka-platter",
            name: "Paneer Tikka Platter",
            description: "Fire-finished paneer with mint chutney.",
            priceMinor: 690,
            imageUrl:
              "https://images.unsplash.com/photo-1567188040759-fb8a883dc9d8?w=320&h=320&fit=crop&q=80",
          },
        ],
      },
    ],
  },
];
