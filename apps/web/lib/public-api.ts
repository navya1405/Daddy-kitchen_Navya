import type { AppRuntimeConfig } from "@repo/config";

type PublicRuntimeConfig = Pick<AppRuntimeConfig, "market">;

type Branch = {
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

type BranchMenu = {
  branch: {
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
  branch: {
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
  Branch,
  BranchMenu,
  Kitchen,
  MarketSnapshot,
  MenuCategory,
  MenuItem,
  OrderDetails,
};

const branchCatalog = {
  UK: [
    {
      id: "uk-outlet-1",
      code: "uk-outlet-1",
      name: "Daddy's Kitchen London Central",
      city: "London",
      address: "22 Baker Street, London",
    },
    {
      id: "uk-outlet-2",
      code: "uk-outlet-2",
      name: "Daddy's Kitchen Birmingham",
      city: "Birmingham",
      address: "48 New Street, Birmingham",
    },
  ],
  IN: [
    {
      id: "in-outlet-1",
      code: "in-outlet-1",
      name: "Daddy's Kitchen Bengaluru",
      city: "Bengaluru",
      address: "12 MG Road, Bengaluru",
    },
    {
      id: "in-outlet-2",
      code: "in-outlet-2",
      name: "Daddy's Kitchen Kochi",
      city: "Kochi",
      address: "18 MG Road, Kochi",
    },
  ],
} satisfies Record<"UK" | "IN", Branch[]>;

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
          ],
          [
            "masala-loaded-fries",
            "Masala Loaded Fries",
            "Crisp fries layered with sauces and pickled onions.",
            620,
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
          ],
          [
            "peri-paneer-rice-bowl",
            "Peri Paneer Rice Bowl",
            "Paneer, peppers, and warm grain bowl seasoning.",
            740,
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
          ],
          [
            "paneer-makhani",
            "Paneer Makhani",
            "Soft paneer in a silky makhani sauce.",
            690,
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
          ],
        ],
      },
    ],
  },
] as const;

function createBranchMenu(
  runtime: PublicRuntimeConfig,
  branch: Branch,
): BranchMenu {
  return {
    branch: {
      id: branch.id,
      code: branch.code,
      name: branch.name,
      city: branch.city,
    },
    kitchens: kitchenCatalog.map((kitchen) => ({
      id: `${branch.code}-${kitchen.id}`,
      name: kitchen.name,
      slug: kitchen.slug,
      categories: kitchen.categories.map((category) => ({
        id: `${branch.code}-${category.id}`,
        name: category.name,
        slug: category.slug,
        menuItems: category.items.map(
          ([itemId, name, description, priceMinor]) => ({
            id: `${branch.code}-${itemId}`,
            name,
            description,
            priceMinor,
            currency: runtime.market.currency,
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

function getBranchesForRuntime(runtime: PublicRuntimeConfig): Branch[] {
  return branchCatalog[runtime.market.market];
}

function hashString(value: string): number {
  return Array.from(value).reduce(
    (total, char) => total + char.charCodeAt(0),
    0,
  );
}

export async function fetchActiveBranches(
  runtime: PublicRuntimeConfig,
): Promise<Branch[]> {
  return getBranchesForRuntime(runtime);
}

export async function fetchBranchMenu(
  runtime: PublicRuntimeConfig,
  branchCode: string,
): Promise<BranchMenu | null> {
  const branch = getBranchesForRuntime(runtime).find(
    (entry) => entry.code === branchCode,
  );

  if (!branch) {
    return null;
  }

  return createBranchMenu(runtime, branch);
}

export async function fetchOrderDetails(
  runtime: PublicRuntimeConfig,
  orderNumber: string,
): Promise<OrderDetails | null> {
  if (!orderNumber.trim()) {
    return null;
  }

  const branches = getBranchesForRuntime(runtime);
  const branch =
    branches.find((entry) => orderNumber.includes(entry.code.toUpperCase())) ??
    branches[0];

  if (!branch) {
    return null;
  }

  const branchMenu = createBranchMenu(runtime, branch);
  const items = branchMenu.kitchens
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
    branch: {
      id: branch.id,
      code: branch.code,
      name: branch.name,
      city: branch.city,
    },
    kitchensInvolved: Array.from(
      new Map(items.map((item) => [item.kitchen.id, item.kitchen])).values(),
    ),
    items,
  };
}
