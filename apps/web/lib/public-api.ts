import type { AppRuntimeConfig } from "@repo/config";

type PublicRuntimeConfig = Pick<AppRuntimeConfig, "market">;

type Outlet = {
  id: string;
  code: string;
  name: string;
  city: string;
  address: string;
};

type MarketSnapshot = {
  currency: string;
  taxMode: "VAT" | "GST";
  paymentProvider: "stripe" | "razorpay";
};

type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  priceMinor: number;
  currency: string;
  /** Public dish photo (catalog / CDN). */
  imageUrl: string;
};

type MenuCategory = {
  id: string;
  name: string;
  slug: string;
  menuItems: MenuItem[];
};

type Kitchen = {
  id: string;
  name: string;
  slug: string;
  categories: MenuCategory[];
};

type OutletMenu = {
  outlet: {
    id: string;
    code: string;
    name: string;
    city: string;
  };
  kitchens: Kitchen[];
  market: MarketSnapshot;
};

type OrderDetails = {
  order: {
    id: string;
    orderNumber: string;
    status: "placed" | "preparing" | "ready" | "completed";
    guestName: string;
    currency: string;
    taxLabel: "VAT" | "GST";
    paymentProvider: "stripe" | "razorpay";
    subtotalMinor: number;
    taxMinor: number;
    totalMinor: number;
    createdAt: string;
  };
  outlet: {
    id: string;
    code: string;
    name: string;
    city: string;
  };
  kitchensInvolved: Array<{ id: string; name: string }>;
  items: Array<{
    id: string;
    menuItemName: string;
    quantity: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
    kitchen: {
      id: string;
      name: string;
    };
  }>;
};

export type {
  Outlet,
  OutletMenu,
  Kitchen,
  MarketSnapshot,
  MenuCategory,
  MenuItem,
  OrderDetails,
};

const outletCatalog = {
  UK: [
    {
      id: "uk-outlet-1",
      code: "uk-outlet-1",
      name: "London Outlet",
      city: "London",
      address: "22 Baker Street, London",
    },
    {
      id: "uk-outlet-2",
      code: "uk-outlet-2",
      name: "Birmingham Outlet",
      city: "Birmingham",
      address: "48 New Street, Birmingham",
    },
  ],
  IN: [
    {
      id: "in-outlet-1",
      code: "in-outlet-1",
      name: "Bengaluru Outlet",
      city: "Bengaluru",
      address: "12 MG Road, Bengaluru",
    },
    {
      id: "in-outlet-2",
      code: "in-outlet-2",
      name: "Kochi Outlet",
      city: "Kochi",
      address: "18 MG Road, Kochi",
    },
  ],
} satisfies Record<"UK" | "IN", Outlet[]>;

const kitchenCatalog = [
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
          [
            "crispy-chicken-pops",
            "Crispy Chicken Pops",
            "Golden fried chicken bites with house spice dust.",
            550,
            "https://images.unsplash.com/photo-1562967914-608f82629710?w=320&h=320&fit=crop&q=80",
          ],
          [
            "masala-loaded-fries",
            "Masala Loaded Fries",
            "Crisp fries layered with sauces and pickled onions.",
            620,
            "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=320&h=320&fit=crop&q=80",
          ],
        ],
      },
      {
        id: "late-night-snacks",
        name: "Late Night Snacks",
        slug: "late-night-snacks",
        items: [
          [
            "smoky-popcorn-chicken",
            "Smoky Popcorn Chicken",
            "Quick comfort bites with a pepper glaze.",
            590,
            "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=320&h=320&fit=crop&q=80",
          ],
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
          [
            "smoky-bbq-rice-bowl",
            "Smoky BBQ Rice Bowl",
            "Charred veg, herbed rice, and smoky barbecue dressing.",
            700,
            "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=320&h=320&fit=crop&q=80",
          ],
          [
            "peri-paneer-rice-bowl",
            "Peri Paneer Rice Bowl",
            "Paneer, peppers, and warm grain bowl seasoning.",
            740,
            "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=320&h=320&fit=crop&q=80",
          ],
        ],
      },
      {
        id: "noodle-bowls",
        name: "Noodle Bowls",
        slug: "noodle-bowls",
        items: [
          [
            "teriyaki-noodle-bowl",
            "Teriyaki Noodle Bowl",
            "Saucy noodles with crisp vegetables and sesame.",
            720,
            "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=320&h=320&fit=crop&q=80",
          ],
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
          [
            "butter-chicken-masala",
            "Butter Chicken Masala",
            "Rich tomato gravy finished with cream and fenugreek.",
            760,
            "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=320&h=320&fit=crop&q=80",
          ],
          [
            "paneer-makhani",
            "Paneer Makhani",
            "Soft paneer in a silky makhani sauce.",
            690,
            "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=320&h=320&fit=crop&q=80",
          ],
        ],
      },
      {
        id: "tandoor",
        name: "Tandoor",
        slug: "tandoor",
        items: [
          [
            "paneer-tikka-platter",
            "Paneer Tikka Platter",
            "Fire-finished paneer with mint chutney.",
            690,
            "https://images.unsplash.com/photo-1567188040759-fb8a883dc9d8?w=320&h=320&fit=crop&q=80",
          ],
        ],
      },
    ],
  },
] as const;

function createOutletMenu(
  runtime: PublicRuntimeConfig,
  outlet: Outlet,
): OutletMenu {
  return {
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name,
      city: outlet.city,
    },
    kitchens: kitchenCatalog.map((kitchen) => ({
      id: `${outlet.code}-${kitchen.id}`,
      name: kitchen.name,
      slug: kitchen.slug,
      categories: kitchen.categories.map((category) => ({
        id: `${outlet.code}-${category.id}`,
        name: category.name,
        slug: category.slug,
        menuItems: category.items.map(
          ([itemId, name, description, priceMinor, imageUrl]) => ({
            id: `${outlet.code}-${itemId}`,
            name,
            description,
            priceMinor,
            currency: runtime.market.currency,
            imageUrl,
          }),
        ),
      })),
    })),
    market: {
      currency: runtime.market.currency,
      taxMode: runtime.market.taxMode,
      paymentProvider: runtime.market.paymentProvider,
    },
  };
}

function getOutletsForRuntime(runtime: PublicRuntimeConfig): Outlet[] {
  return outletCatalog[runtime.market.market];
}

function hashString(value: string): number {
  return Array.from(value).reduce(
    (total, char) => total + char.charCodeAt(0),
    0,
  );
}

export async function fetchActiveOutlets(
  runtime: PublicRuntimeConfig,
): Promise<Outlet[]> {
  return getOutletsForRuntime(runtime);
}

export async function fetchOutletMenu(
  runtime: PublicRuntimeConfig,
  outletCode: string,
): Promise<OutletMenu | null> {
  const outlet = getOutletsForRuntime(runtime).find(
    (entry) => entry.code === outletCode,
  );

  if (!outlet) {
    return null;
  }

  return createOutletMenu(runtime, outlet);
}

export async function fetchOrderDetails(
  runtime: PublicRuntimeConfig,
  orderNumber: string,
): Promise<OrderDetails | null> {
  if (!orderNumber.trim()) {
    return null;
  }

  const outlets = getOutletsForRuntime(runtime);
  const outlet =
    outlets.find((entry) => orderNumber.includes(entry.code.toUpperCase())) ??
    outlets[0];

  if (!outlet) {
    return null;
  }

  const outletMenu = createOutletMenu(runtime, outlet);
  const items = outletMenu.kitchens
    .flatMap((kitchen) =>
      kitchen.categories.flatMap((category) =>
        category.menuItems.slice(0, 1).map((item, index) => ({
          id: `${orderNumber}-${index + 1}`,
          menuItemName: item.name,
          quantity: index + 1,
          unitPriceMinor: item.priceMinor,
          lineTotalMinor: item.priceMinor * (index + 1),
          kitchen: {
            id: kitchen.id,
            name: kitchen.name,
          },
        })),
      ),
    )
    .slice(0, 3);

  const subtotalMinor = items.reduce(
    (total, item) => total + item.lineTotalMinor,
    0,
  );
  const taxMinor = Math.round(
    subtotalMinor * (runtime.market.taxMode === "VAT" ? 0.2 : 0.05),
  );
  const statuses = ["placed", "preparing", "ready", "completed"] as const;
  const status = statuses[hashString(orderNumber) % statuses.length]!;

  return {
    order: {
      id: `order-${orderNumber}`,
      orderNumber,
      status,
      guestName: "Guest",
      currency: runtime.market.currency,
      taxLabel: runtime.market.taxMode,
      paymentProvider: runtime.market.paymentProvider,
      subtotalMinor,
      taxMinor,
      totalMinor: subtotalMinor + taxMinor,
      createdAt: new Date().toISOString(),
    },
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name,
      city: outlet.city,
    },
    kitchensInvolved: Array.from(
      new Map(items.map((item) => [item.kitchen.id, item.kitchen])).values(),
    ),
    items,
  };
}
