import { PrismaPg } from "@prisma/adapter-pg";
import { createHash } from "node:crypto";

import { PrismaClient } from "../generated/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to run Prisma seeds.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const kitchenNames = [
  "Bites Kitchen",
  "Treat Kitchen",
  "Diet Kitchen",
  "Bowls Kitchen",
  "Weekend Kitchen",
  "Indian Kitchen",
] as const;

const marketBranchSeeds = {
  UK: [
    {
      code: "uk-br1",
      name: "Daddy's Kitchen London Central",
      city: "London",
      address: "22 Baker Street, London",
      kdsPin: "1111",
    },
    {
      code: "uk-br2",
      name: "Daddy's Kitchen Birmingham",
      city: "Birmingham",
      address: "48 New Street, Birmingham",
      kdsPin: "2222",
    },
    {
      code: "uk-br3",
      name: "Daddy's Kitchen Manchester",
      city: "Manchester",
      address: "15 Market Street, Manchester",
      kdsPin: "3333",
    },
    {
      code: "uk-br4",
      name: "Daddy's Kitchen Leeds",
      city: "Leeds",
      address: "10 Park Row, Leeds",
      kdsPin: "4444",
    },
  ],
  IN: [
    {
      code: "in-br1",
      name: "Daddy's Kitchen Bengaluru",
      city: "Bengaluru",
      address: "12 MG Road, Bengaluru",
      kdsPin: "1111",
    },
    {
      code: "in-br2",
      name: "Daddy's Kitchen Mumbai",
      city: "Mumbai",
      address: "18 Linking Road, Mumbai",
      kdsPin: "2222",
    },
    {
      code: "in-br3",
      name: "Daddy's Kitchen Hyderabad",
      city: "Hyderabad",
      address: "9 Jubilee Hills, Hyderabad",
      kdsPin: "3333",
    },
    {
      code: "in-br4",
      name: "Daddy's Kitchen Chennai",
      city: "Chennai",
      address: "27 Anna Salai, Chennai",
      kdsPin: "4444",
    },
  ],
} as const;

const kitchenMenus = {
  "Bites Kitchen": {
    categories: ["Street Bites", "Loaded Snacks"],
    items: [
      { category: "Street Bites", name: "Crispy Chicken Pops", basePrice: 550 },
      {
        category: "Loaded Snacks",
        name: "Cheesy Loaded Fries",
        basePrice: 620,
      },
    ],
  },
  "Treat Kitchen": {
    categories: ["Desserts", "Milkshakes"],
    items: [
      { category: "Desserts", name: "Chocolate Fudge Slice", basePrice: 480 },
      { category: "Milkshakes", name: "Vanilla Cookie Shake", basePrice: 520 },
    ],
  },
  "Diet Kitchen": {
    categories: ["Lean Meals", "Protein Bowls"],
    items: [
      { category: "Lean Meals", name: "Grilled Herb Chicken", basePrice: 780 },
      {
        category: "Protein Bowls",
        name: "Quinoa Protein Bowl",
        basePrice: 740,
      },
    ],
  },
  "Bowls Kitchen": {
    categories: ["Rice Bowls", "Noodle Bowls"],
    items: [
      { category: "Rice Bowls", name: "Smoky BBQ Rice Bowl", basePrice: 700 },
      {
        category: "Noodle Bowls",
        name: "Teriyaki Noodle Bowl",
        basePrice: 720,
      },
    ],
  },
  "Weekend Kitchen": {
    categories: ["Family Platters", "Weekend Specials"],
    items: [
      {
        category: "Family Platters",
        name: "Family Feast Platter",
        basePrice: 1200,
      },
      {
        category: "Weekend Specials",
        name: "Sunday Roast Box",
        basePrice: 980,
      },
    ],
  },
  "Indian Kitchen": {
    categories: ["Curries", "Tandoor"],
    items: [
      { category: "Curries", name: "Butter Chicken Masala", basePrice: 760 },
      { category: "Tandoor", name: "Paneer Tikka Platter", basePrice: 690 },
    ],
  },
} as const;

const marketAdminSeed = {
  UK: {
    superAdminEmail: "superadmin.uk@demo.daddys",
    superAdminName: "UK Super Admin",
  },
  IN: {
    superAdminEmail: "superadmin.in@demo.daddys",
    superAdminName: "IN Super Admin",
  },
} as const;

function hashValue(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function getMarket(): "UK" | "IN" {
  const market = process.env.APP_MARKET?.toUpperCase();
  if (market === "UK" || market === "IN") {
    return market;
  }

  throw new Error("APP_MARKET must be set to UK or IN before running seed.");
}

function getMarketPricing(market: "UK" | "IN"): {
  currency: "GBP" | "INR";
  multiplier: number;
} {
  if (market === "UK") {
    return { currency: "GBP", multiplier: 1 };
  }

  return { currency: "INR", multiplier: 100 };
}

async function main() {
  const market = getMarket();
  const branches = marketBranchSeeds[market];
  const marketAdmins = marketAdminSeed[market];
  const pricing = getMarketPricing(market);
  const adminPasswordHash = hashValue("Demo@1234");

  for (const branchSeed of branches) {
    const branch = await prisma.branch.upsert({
      where: { code: branchSeed.code },
      update: {
        name: branchSeed.name,
        city: branchSeed.city,
        address: branchSeed.address,
        kdsPinHash: hashValue(branchSeed.kdsPin),
      },
      create: {
        code: branchSeed.code,
        name: branchSeed.name,
        city: branchSeed.city,
        address: branchSeed.address,
        kdsPinHash: hashValue(branchSeed.kdsPin),
      },
    });

    await prisma.staffUser.upsert({
      where: {
        email: `admin.${branchSeed.code.replace(/-/g, ".")}@demo.daddys`,
      },
      update: {
        displayName: `Admin ${branchSeed.code.toUpperCase()}`,
        role: "branch_admin",
        branchId: branch.id,
        passwordHash: adminPasswordHash,
      },
      create: {
        email: `admin.${branchSeed.code.replace(/-/g, ".")}@demo.daddys`,
        displayName: `Admin ${branchSeed.code.toUpperCase()}`,
        role: "branch_admin",
        branchId: branch.id,
        passwordHash: adminPasswordHash,
      },
    });

    for (const [kitchenIndex, kitchenName] of kitchenNames.entries()) {
      const kitchenSlug = slugify(kitchenName);
      const kitchen = await prisma.kitchen.upsert({
        where: {
          branchId_slug: {
            branchId: branch.id,
            slug: kitchenSlug,
          },
        },
        update: {
          name: kitchenName,
          sortOrder: kitchenIndex,
          isActive: true,
        },
        create: {
          branchId: branch.id,
          name: kitchenName,
          slug: kitchenSlug,
          sortOrder: kitchenIndex,
          isActive: true,
        },
      });

      const menuConfig = kitchenMenus[kitchenName];
      const categoryIdByName = new Map<string, string>();

      for (const [
        categoryIndex,
        categoryName,
      ] of menuConfig.categories.entries()) {
        const categorySlug = slugify(categoryName);
        const category = await prisma.menuCategory.upsert({
          where: {
            branchId_kitchenId_slug: {
              branchId: branch.id,
              kitchenId: kitchen.id,
              slug: categorySlug,
            },
          },
          update: {
            name: categoryName,
            sortOrder: categoryIndex,
            isActive: true,
          },
          create: {
            branchId: branch.id,
            kitchenId: kitchen.id,
            name: categoryName,
            slug: categorySlug,
            sortOrder: categoryIndex,
            isActive: true,
          },
        });

        categoryIdByName.set(categoryName, category.id);
      }

      for (const [itemIndex, item] of menuConfig.items.entries()) {
        const itemSlug = slugify(item.name);
        const categoryId = categoryIdByName.get(item.category);

        if (!categoryId) {
          throw new Error(
            `Missing category '${item.category}' for '${kitchenName}'.`,
          );
        }

        await prisma.menuItem.upsert({
          where: {
            branchId_kitchenId_slug: {
              branchId: branch.id,
              kitchenId: kitchen.id,
              slug: itemSlug,
            },
          },
          update: {
            categoryId,
            name: item.name,
            description: `${item.name} from ${kitchenName}`,
            priceMinor: item.basePrice * pricing.multiplier,
            currency: pricing.currency,
            isAvailable: true,
            sortOrder: itemIndex,
          },
          create: {
            branchId: branch.id,
            kitchenId: kitchen.id,
            categoryId,
            name: item.name,
            slug: itemSlug,
            description: `${item.name} from ${kitchenName}`,
            priceMinor: item.basePrice * pricing.multiplier,
            currency: pricing.currency,
            isAvailable: true,
            sortOrder: itemIndex,
          },
        });
      }
    }
  }

  await prisma.staffUser.upsert({
    where: { email: marketAdmins.superAdminEmail },
    update: {
      displayName: marketAdmins.superAdminName,
      role: "country_super_admin",
      branchId: null,
      passwordHash: adminPasswordHash,
    },
    create: {
      email: marketAdmins.superAdminEmail,
      displayName: marketAdmins.superAdminName,
      role: "country_super_admin",
      branchId: null,
      passwordHash: adminPasswordHash,
    },
  });

  console.log(`Seed complete for market ${market}.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
