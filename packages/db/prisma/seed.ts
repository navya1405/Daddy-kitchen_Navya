import { PrismaPg } from "@prisma/adapter-pg";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";

import { PrismaClient } from "../generated/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to run Prisma seeds.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  advanced: {
    database: {
      generateId: "uuid",
    },
  },
  secret: process.env.BETTER_AUTH_SECRET ?? process.env.JWT_ACCESS_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? process.env.PUBLIC_APP_URL,
  basePath: "/api/auth",
  emailAndPassword: {
    enabled: true,
  },
});

const brandSeeds = [
  {
    code: "bites",
    slug: "bites",
    name: "Bites",
    description: "Street food and loaded snacks.",
  },
  {
    code: "treats",
    slug: "treats",
    name: "Treats",
    description: "Desserts and shakes.",
  },
  {
    code: "diet-kitchen",
    slug: "diet-kitchen",
    name: "Diet Kitchen",
    description: "Lean meals and protein-focused plates.",
  },
  {
    code: "bowls-kitchen",
    slug: "bowls-kitchen",
    name: "Bowls Kitchen",
    description: "Rice bowls and noodle bowls.",
  },
  {
    code: "weekend-kitchen",
    slug: "weekend-kitchen",
    name: "Weekend Kitchen",
    description: "Family platters and weekend specials.",
  },
  {
    code: "indian-kitchen",
    slug: "indian-kitchen",
    name: "Indian Kitchen",
    description: "Curries and tandoor dishes.",
  },
] as const;

const marketOutletSeeds = {
  UK: [
    {
      code: "uk-outlet-1",
      name: "Daddy's Kitchen London Central",
      city: "London",
      address: "22 Baker Street, London",
      postalCode: "NW1 6XE",
      timezone: "Europe/London",
    },
    {
      code: "uk-outlet-2",
      name: "Daddy's Kitchen Birmingham",
      city: "Birmingham",
      address: "48 New Street, Birmingham",
      postalCode: "B2 4QQ",
      timezone: "Europe/London",
    },
  ],
  IN: [
    {
      code: "in-outlet-1",
      name: "Daddy's Kitchen Bengaluru",
      city: "Bengaluru",
      address: "12 MG Road, Bengaluru",
      postalCode: "560001",
      timezone: "Asia/Kolkata",
    },
    {
      code: "in-outlet-2",
      name: "Daddy's Kitchen Kochi",
      city: "Kochi",
      address: "18 MG Road, Kochi",
      postalCode: "682016",
      timezone: "Asia/Kolkata",
    },
  ],
} as const;

const brandCatalogs = {
  bites: {
    categories: ["Street Bites", "Loaded Snacks"],
    items: [
      {
        category: "Street Bites",
        name: "Crispy Chicken Pops",
        priceMinor: 550,
        foodType: "non_veg",
      },
      {
        category: "Loaded Snacks",
        name: "Cheesy Loaded Fries",
        priceMinor: 620,
        foodType: "veg",
      },
    ],
  },
  treats: {
    categories: ["Desserts", "Milkshakes"],
    items: [
      {
        category: "Desserts",
        name: "Chocolate Fudge Slice",
        priceMinor: 480,
        foodType: "contains_egg",
      },
      {
        category: "Milkshakes",
        name: "Vanilla Cookie Shake",
        priceMinor: 520,
        foodType: "veg",
      },
    ],
  },
  "diet-kitchen": {
    categories: ["Lean Meals", "Protein Bowls"],
    items: [
      {
        category: "Lean Meals",
        name: "Grilled Herb Chicken",
        priceMinor: 780,
        foodType: "non_veg",
      },
      {
        category: "Protein Bowls",
        name: "Quinoa Protein Bowl",
        priceMinor: 740,
        foodType: "veg",
      },
    ],
  },
  "bowls-kitchen": {
    categories: ["Rice Bowls", "Noodle Bowls"],
    items: [
      {
        category: "Rice Bowls",
        name: "Smoky BBQ Rice Bowl",
        priceMinor: 700,
        foodType: "non_veg",
      },
      {
        category: "Noodle Bowls",
        name: "Teriyaki Noodle Bowl",
        priceMinor: 720,
        foodType: "veg",
      },
    ],
  },
  "weekend-kitchen": {
    categories: ["Family Platters", "Weekend Specials"],
    items: [
      {
        category: "Family Platters",
        name: "Family Feast Platter",
        priceMinor: 1200,
        foodType: "non_veg",
      },
      {
        category: "Weekend Specials",
        name: "Sunday Roast Box",
        priceMinor: 980,
        foodType: "non_veg",
      },
    ],
  },
  "indian-kitchen": {
    categories: ["Curries", "Tandoor"],
    items: [
      {
        category: "Curries",
        name: "Butter Chicken Masala",
        priceMinor: 760,
        foodType: "non_veg",
      },
      {
        category: "Tandoor",
        name: "Paneer Tikka Platter",
        priceMinor: 690,
        foodType: "veg",
      },
    ],
  },
} as const;

const seededPassword = process.env.SEED_PASSWORD ?? "Password123!";

const seededAuthUsers = {
  superAdmin: {
    name: "Daddy's Kitchen Super Admin",
    email: "superadmin@daddyskitchen.com",
    password: seededPassword,
  },
  outletAdminByMarket: {
    UK: {
      name: "Daddy's Kitchen UK Outlet Admin",
      email: "uk-admin@daddyskitchen.com",
      password: seededPassword,
    },
    IN: {
      name: "Daddy's Kitchen IN Outlet Admin",
      email: "in-admin@daddyskitchen.com",
      password: seededPassword,
    },
  },
} as const;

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

function getCurrencyCode(market: "UK" | "IN"): string {
  return market === "UK" ? "GBP" : "INR";
}

async function ensureAuthUser(seedUser: {
  name: string;
  email: string;
  password: string;
}) {
  const existingUser = await prisma.user.findUnique({
    where: { email: seedUser.email },
    select: { id: true },
  });

  if (existingUser) {
    await prisma.user.update({
      where: { id: existingUser.id },
      data: { name: seedUser.name },
    });

    return existingUser;
  }

  const result = await auth.api.signUpEmail({
    body: {
      name: seedUser.name,
      email: seedUser.email,
      password: seedUser.password,
    },
  });

  return result.user;
}

async function main() {
  const market = getMarket();
  const currencyCode = getCurrencyCode(market);
  const outlets = marketOutletSeeds[market];
  let firstOutletId: string | null = null;
  let firstOutletCode: string | null = null;
  const brandIdByCode = new Map<string, string>();

  for (const [brandIndex, brandSeed] of brandSeeds.entries()) {
    const brand = await prisma.brand.upsert({
      where: { code: brandSeed.code },
      update: {
        slug: brandSeed.slug,
        name: brandSeed.name,
        description: brandSeed.description,
        sortOrder: brandIndex,
        isActive: true,
      },
      create: {
        code: brandSeed.code,
        slug: brandSeed.slug,
        name: brandSeed.name,
        description: brandSeed.description,
        sortOrder: brandIndex,
      },
    });

    brandIdByCode.set(brandSeed.code, brand.id);
  }

  for (const outletSeed of outlets) {
    const outlet = await prisma.outlet.upsert({
      where: { code: outletSeed.code },
      update: {
        name: outletSeed.name,
        market,
        status: "active",
        city: outletSeed.city,
        address: outletSeed.address,
        postalCode: outletSeed.postalCode,
        timezone: outletSeed.timezone,
        defaultDeliveryRadiusKm: 8,
        isActive: true,
      },
      create: {
        code: outletSeed.code,
        name: outletSeed.name,
        market,
        status: "active",
        city: outletSeed.city,
        address: outletSeed.address,
        postalCode: outletSeed.postalCode,
        timezone: outletSeed.timezone,
        defaultDeliveryRadiusKm: 8,
      },
    });

    await prisma.deliveryZone.upsert({
      where: {
        outletId_code: {
          outletId: outlet.id,
          code: outletSeed.postalCode,
        },
      },
      update: {
        market,
        type: "postal_code",
        name: `${outletSeed.city} Core Zone`,
        radiusKm: 8,
        isDefault: true,
        isActive: true,
      },
      create: {
        outletId: outlet.id,
        market,
        type: "postal_code",
        code: outletSeed.postalCode,
        name: `${outletSeed.city} Core Zone`,
        radiusKm: 8,
        isDefault: true,
      },
    });

    if (!firstOutletId) {
      firstOutletId = outlet.id;
      firstOutletCode = outlet.code;
    }

    for (const [brandIndex, brandSeed] of brandSeeds.entries()) {
      const brandId = brandIdByCode.get(brandSeed.code);
      if (!brandId) {
        throw new Error(`Missing brand seed for '${brandSeed.code}'.`);
      }

      const kitchenName = brandSeed.name.endsWith("Kitchen")
        ? brandSeed.name
        : `${brandSeed.name} Kitchen`;

      const kitchen = await prisma.kitchen.upsert({
        where: {
          outletId_brandId: {
            outletId: outlet.id,
            brandId,
          },
        },
        update: {
          name: kitchenName,
          slug: brandSeed.slug,
          stationCode: brandSeed.code.toUpperCase().replace(/[^A-Z0-9]+/g, "_"),
          sortOrder: brandIndex,
          isActive: true,
        },
        create: {
          outletId: outlet.id,
          brandId,
          name: kitchenName,
          slug: brandSeed.slug,
          stationCode: brandSeed.code.toUpperCase().replace(/[^A-Z0-9]+/g, "_"),
          sortOrder: brandIndex,
        },
      });

      const menuConfig = brandCatalogs[brandSeed.code];
      const categoryIdByName = new Map<string, string>();

      for (const [
        categoryIndex,
        categoryName,
      ] of menuConfig.categories.entries()) {
        const category = await prisma.category.upsert({
          where: {
            kitchenId_slug: {
              kitchenId: kitchen.id,
              slug: slugify(categoryName),
            },
          },
          update: {
            brandId,
            name: categoryName,
            sortOrder: categoryIndex,
            isActive: true,
          },
          create: {
            kitchenId: kitchen.id,
            brandId,
            name: categoryName,
            slug: slugify(categoryName),
            sortOrder: categoryIndex,
          },
        });

        categoryIdByName.set(categoryName, category.id);
      }

      for (const [itemIndex, item] of menuConfig.items.entries()) {
        const categoryId = categoryIdByName.get(item.category);
        if (!categoryId) {
          throw new Error(
            `Missing category '${item.category}' for '${brandSeed.name}'.`,
          );
        }

        await prisma.menuItem.upsert({
          where: {
            kitchenId_slug: {
              kitchenId: kitchen.id,
              slug: slugify(item.name),
            },
          },
          update: {
            brandId,
            categoryId,
            name: item.name,
            description: `${item.name} from ${brandSeed.name}`,
            priceMinor: item.priceMinor,
            currencyCode,
            foodType: item.foodType,
            isActive: true,
            isAvailable: true,
            sortOrder: itemIndex,
          },
          create: {
            kitchenId: kitchen.id,
            brandId,
            categoryId,
            name: item.name,
            slug: slugify(item.name),
            description: `${item.name} from ${brandSeed.name}`,
            priceMinor: item.priceMinor,
            currencyCode,
            foodType: item.foodType,
            sortOrder: itemIndex,
          },
        });
      }
    }
  }

  if (!firstOutletId) {
    throw new Error(`No outlet was seeded for market ${market}.`);
  }

  if (!firstOutletCode) {
    throw new Error(`No outlet code was resolved for market ${market}.`);
  }

  const superAdminUser = await ensureAuthUser(seededAuthUsers.superAdmin);
  const outletAdminUser = await ensureAuthUser(
    seededAuthUsers.outletAdminByMarket[market],
  );

  const existingSuperAdminMembership = await prisma.userMembership.findFirst({
    where: {
      userId: superAdminUser.id,
      role: "super_admin",
      outletId: null,
    },
    select: { id: true },
  });

  if (existingSuperAdminMembership) {
    await prisma.userMembership.update({
      where: { id: existingSuperAdminMembership.id },
      data: { isActive: true },
    });
  } else {
    await prisma.userMembership.create({
      data: {
        userId: superAdminUser.id,
        role: "super_admin",
      },
    });
  }

  await prisma.userMembership.upsert({
    where: {
      userId_role_outletId: {
        userId: outletAdminUser.id,
        role: "outlet_admin",
        outletId: firstOutletId,
      },
    },
    update: {
      isActive: true,
    },
    create: {
      userId: outletAdminUser.id,
      outletId: firstOutletId,
      role: "outlet_admin",
    },
  });

  console.log(`Seed complete for market ${market}.`);
  console.log("Seeded auth credentials:");
  console.log(
    `- super admin: ${seededAuthUsers.superAdmin.email} / ${seededAuthUsers.superAdmin.password}`,
  );
  console.log(
    `- outlet admin (${firstOutletCode} only): ${seededAuthUsers.outletAdminByMarket[market].email} / ${seededAuthUsers.outletAdminByMarket[market].password}`,
  );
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
