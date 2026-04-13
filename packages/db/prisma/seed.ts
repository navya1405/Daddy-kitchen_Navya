import { PrismaPg } from "@prisma/adapter-pg";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";

import { PrismaClient } from "../dist/client.js";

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

const kitchenNames = [
  "Bites Kitchen",
  "Treat Kitchen",
  "Diet Kitchen",
  "Bowls Kitchen",
  "Weekend Kitchen",
  "Indian Kitchen",
] as const;

const marketOutletSeeds = {
  UK: [
    {
      code: "uk-outlet-1",
      name: "Daddy's Kitchen London Central",
      city: "London",
      address: "22 Baker Street, London",
    },
    {
      code: "uk-outlet-2",
      name: "Daddy's Kitchen Birmingham",
      city: "Birmingham",
      address: "48 New Street, Birmingham",
    },
  ],
  IN: [
    {
      code: "in-outlet-1",
      name: "Daddy's Kitchen Bengaluru",
      city: "Bengaluru",
      address: "12 MG Road, Bengaluru",
    },
    {
      code: "in-outlet-2",
      name: "Daddy's Kitchen Kochi",
      city: "Kochi",
      address: "18 MG Road, Kochi",
    },
  ],
} as const;

const kitchenMenus = {
  "Bites Kitchen": {
    categories: ["Street Bites", "Loaded Snacks"],
    items: [
      {
        category: "Street Bites",
        name: "Crispy Chicken Pops",
        priceMinor: 550,
      },
      {
        category: "Loaded Snacks",
        name: "Cheesy Loaded Fries",
        priceMinor: 620,
      },
    ],
  },
  "Treat Kitchen": {
    categories: ["Desserts", "Milkshakes"],
    items: [
      { category: "Desserts", name: "Chocolate Fudge Slice", priceMinor: 480 },
      { category: "Milkshakes", name: "Vanilla Cookie Shake", priceMinor: 520 },
    ],
  },
  "Diet Kitchen": {
    categories: ["Lean Meals", "Protein Bowls"],
    items: [
      { category: "Lean Meals", name: "Grilled Herb Chicken", priceMinor: 780 },
      {
        category: "Protein Bowls",
        name: "Quinoa Protein Bowl",
        priceMinor: 740,
      },
    ],
  },
  "Bowls Kitchen": {
    categories: ["Rice Bowls", "Noodle Bowls"],
    items: [
      { category: "Rice Bowls", name: "Smoky BBQ Rice Bowl", priceMinor: 700 },
      {
        category: "Noodle Bowls",
        name: "Teriyaki Noodle Bowl",
        priceMinor: 720,
      },
    ],
  },
  "Weekend Kitchen": {
    categories: ["Family Platters", "Weekend Specials"],
    items: [
      {
        category: "Family Platters",
        name: "Family Feast Platter",
        priceMinor: 1200,
      },
      {
        category: "Weekend Specials",
        name: "Sunday Roast Box",
        priceMinor: 980,
      },
    ],
  },
  "Indian Kitchen": {
    categories: ["Curries", "Tandoor"],
    items: [
      { category: "Curries", name: "Butter Chicken Masala", priceMinor: 760 },
      { category: "Tandoor", name: "Paneer Tikka Platter", priceMinor: 690 },
    ],
  },
} as const;

const seededPassword = "something";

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
  const outlets = marketOutletSeeds[market];
  let firstOutletId: string | null = null;
  let firstOutletCode: string | null = null;

  for (const outletSeed of outlets) {
    const outlet = await prisma.outlet.upsert({
      where: { code: outletSeed.code },
      update: {
        name: outletSeed.name,
        market,
        status: "active",
        city: outletSeed.city,
        address: outletSeed.address,
        isActive: true,
      },
      create: {
        code: outletSeed.code,
        name: outletSeed.name,
        market,
        status: "active",
        city: outletSeed.city,
        address: outletSeed.address,
      },
    });

    if (!firstOutletId) {
      firstOutletId = outlet.id;
      firstOutletCode = outlet.code;
    }

    for (const [kitchenIndex, kitchenName] of kitchenNames.entries()) {
      const kitchenSlug = slugify(kitchenName);
      const kitchen = await prisma.kitchen.upsert({
        where: {
          outletId_slug: {
            outletId: outlet.id,
            slug: kitchenSlug,
          },
        },
        update: {
          name: kitchenName,
          sortOrder: kitchenIndex,
          isActive: true,
        },
        create: {
          outletId: outlet.id,
          name: kitchenName,
          slug: kitchenSlug,
          sortOrder: kitchenIndex,
        },
      });

      const menuConfig = kitchenMenus[kitchenName];
      const categoryIdByName = new Map<string, string>();

      for (const [
        categoryIndex,
        categoryName,
      ] of menuConfig.categories.entries()) {
        const categorySlug = slugify(categoryName);
        const category = await prisma.category.upsert({
          where: {
            kitchenId_slug: {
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
            kitchenId: kitchen.id,
            name: categoryName,
            slug: categorySlug,
            sortOrder: categoryIndex,
          },
        });

        categoryIdByName.set(categoryName, category.id);
      }

      for (const [itemIndex, item] of menuConfig.items.entries()) {
        const categoryId = categoryIdByName.get(item.category);
        if (!categoryId) {
          throw new Error(
            `Missing category '${item.category}' for '${kitchenName}'.`,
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
            categoryId,
            name: item.name,
            description: `${item.name} from ${kitchenName}`,
            priceMinor: item.priceMinor,
            isAvailable: true,
            sortOrder: itemIndex,
          },
          create: {
            kitchenId: kitchen.id,
            categoryId,
            name: item.name,
            slug: slugify(item.name),
            description: `${item.name} from ${kitchenName}`,
            priceMinor: item.priceMinor,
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
