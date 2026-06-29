import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";

import { Prisma, type MembershipRole } from "@prisma/client";

import { createPrismaClient } from "../src/client";
import { BRAND_CATALOGS, BRAND_SEEDS } from "./seeds/catalog";
import {
  buildAllergens,
  buildCategoryDescription,
  buildStationCode,
  DEFAULT_OPERATING_HOURS,
  getCurrencyCode,
  getMarket,
  mapFoodType,
  scalePriceMinor,
} from "./seeds/helpers";
import { MARKET_OUTLET_SEEDS, SEEDED_AUTH_USERS } from "./seeds/markets";
import type { SeedAuthUser } from "./seeds/types";

const prisma = createPrismaClient();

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

function getBrandCatalog(brandCode: string) {
  const catalog = BRAND_CATALOGS[brandCode];

  if (!catalog) {
    throw new Error(`Missing catalog seed for brand '${brandCode}'.`);
  }

  return catalog;
}

async function ensureAuthUser(seedUser: SeedAuthUser) {
  const existingUser = await prisma.user.findUnique({
    where: { email: seedUser.email },
    select: { id: true },
  });

  if (existingUser) {
    await prisma.user.update({
      where: { id: existingUser.id },
      data: { name: seedUser.name, emailVerified: true },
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

  await prisma.user.update({
    where: { id: result.user.id },
    data: { emailVerified: true },
  });

  return result.user;
}

async function ensureOutletMembership(input: {
  userId: string;
  outletId: string;
  role: MembershipRole;
}) {
  await prisma.userMembership.upsert({
    where: {
      userId_role_outletId: {
        userId: input.userId,
        role: input.role,
        outletId: input.outletId,
      },
    },
    update: {
      isActive: true,
    },
    create: {
      userId: input.userId,
      outletId: input.outletId,
      role: input.role,
    },
  });
}

async function seedBrands() {
  const brandIdByCode = new Map<string, string>();

  for (const [brandIndex, brandSeed] of BRAND_SEEDS.entries()) {
    const brand = await prisma.brand.upsert({
      where: { code: brandSeed.code },
      update: {
        slug: brandSeed.slug,
        name: brandSeed.name,
        description: brandSeed.description,
        logoUrl: brandSeed.logoUrl,
        sortOrder: brandIndex,
        isActive: true,
      },
      create: {
        code: brandSeed.code,
        slug: brandSeed.slug,
        name: brandSeed.name,
        description: brandSeed.description,
        logoUrl: brandSeed.logoUrl,
        sortOrder: brandIndex,
      },
    });

    brandIdByCode.set(brandSeed.code, brand.id);
  }

  return brandIdByCode;
}

async function seedOutletCatalog(input: {
  outletId: string;
  market: "UK" | "IN";
  currencyCode: string;
  brandIdByCode: Map<string, string>;
}) {
  for (const [brandIndex, brandSeed] of BRAND_SEEDS.entries()) {
    const brandId = input.brandIdByCode.get(brandSeed.code);

    if (!brandId) {
      throw new Error(`Missing brand seed for '${brandSeed.code}'.`);
    }

    const catalog = getBrandCatalog(brandSeed.code);

    const kitchen = await prisma.kitchen.upsert({
      where: {
        outletId_brandId: {
          outletId: input.outletId,
          brandId,
        },
      },
      update: {
        name: brandSeed.name,
        slug: catalog.slug,
        stationCode: buildStationCode(brandSeed.code),
        sortOrder: brandIndex,
        prepLeadTimeMinutes: brandSeed.prepLeadTimeMinutes,
        acceptsInstant: true,
        acceptsPreOrders: true,
        operatingHours: DEFAULT_OPERATING_HOURS,
        status: "open",
        isAcceptingOrders: true,
        isActive: true,
      },
      create: {
        outletId: input.outletId,
        brandId,
        name: brandSeed.name,
        slug: catalog.slug,
        stationCode: buildStationCode(brandSeed.code),
        sortOrder: brandIndex,
        prepLeadTimeMinutes: brandSeed.prepLeadTimeMinutes,
        acceptsInstant: true,
        acceptsPreOrders: true,
        operatingHours: DEFAULT_OPERATING_HOURS,
        status: "open",
        isAcceptingOrders: true,
      },
    });

    const categoryIdBySlug = new Map<string, string>();

    for (const [categoryIndex, category] of catalog.categories.entries()) {
      const categoryRecord = await prisma.category.upsert({
        where: {
          kitchenId_slug: {
            kitchenId: kitchen.id,
            slug: category.slug,
          },
        },
        update: {
          brandId,
          name: category.name,
          description: buildCategoryDescription(kitchen.name, category.name),
          sortOrder: categoryIndex,
          isActive: true,
        },
        create: {
          kitchenId: kitchen.id,
          brandId,
          name: category.name,
          slug: category.slug,
          description: buildCategoryDescription(kitchen.name, category.name),
          sortOrder: categoryIndex,
          isActive: true,
        },
      });

      categoryIdBySlug.set(category.slug, categoryRecord.id);
    }

    for (const category of catalog.categories) {
      const categoryId = categoryIdBySlug.get(category.slug);

      if (!categoryId) {
        throw new Error(
          `Missing category '${category.slug}' for brand '${brandSeed.code}'.`,
        );
      }

      for (const [itemIndex, item] of category.items.entries()) {
        await prisma.menuItem.upsert({
          where: {
            kitchenId_slug: {
              kitchenId: kitchen.id,
              slug: item.id,
            },
          },
          update: {
            brandId,
            categoryId,
            name: item.name,
            description: item.description,
            imageUrl: item.imageUrl,
            priceMinor: scalePriceMinor(item.priceMinor, input.market),
            currencyCode: input.currencyCode,
            foodType: mapFoodType(item.foodType),
            calories: item.calories ?? null,
            allergens: buildAllergens(item.foodType),
            dietaryTags: item.dietaryTags ?? [],
            isActive: true,
            isAvailable: true,
            isDeliveryAvailable: true,
            isPickupAvailable: true,
            isWalkInAvailable: true,
            isPreOrderOnly: false,
            sortOrder: itemIndex,
          },
          create: {
            kitchenId: kitchen.id,
            brandId,
            categoryId,
            name: item.name,
            slug: item.id,
            description: item.description,
            imageUrl: item.imageUrl,
            priceMinor: scalePriceMinor(item.priceMinor, input.market),
            currencyCode: input.currencyCode,
            foodType: mapFoodType(item.foodType),
            calories: item.calories ?? null,
            allergens: buildAllergens(item.foodType),
            dietaryTags: item.dietaryTags ?? [],
            isActive: true,
            isAvailable: true,
            isDeliveryAvailable: true,
            isPickupAvailable: true,
            isWalkInAvailable: true,
            isPreOrderOnly: false,
            sortOrder: itemIndex,
          },
        });
      }
    }
  }
}

async function ensureMemberships(input: {
  firstOutletId: string;
  firstOutletCode: string;
  market: "UK" | "IN";
}) {
  const superAdminUser = await ensureAuthUser(SEEDED_AUTH_USERS.superAdmin);
  const outletAdminUser = await ensureAuthUser(
    SEEDED_AUTH_USERS.outletAdminByMarket[input.market],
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
        outletId: input.firstOutletId,
      },
    },
    update: {
      isActive: true,
    },
    create: {
      userId: outletAdminUser.id,
      outletId: input.firstOutletId,
      role: "outlet_admin",
    },
  });

  return {
    superAdminEmail: SEEDED_AUTH_USERS.superAdmin.email,
    superAdminPassword: SEEDED_AUTH_USERS.superAdmin.password,
    outletAdminEmail: SEEDED_AUTH_USERS.outletAdminByMarket[input.market].email,
    outletAdminPassword:
      SEEDED_AUTH_USERS.outletAdminByMarket[input.market].password,
    firstOutletCode: input.firstOutletCode,
  };
}

async function ensureStaffUsers(input: {
  firstOutletId: string;
  market: "UK" | "IN";
}) {
  const { firstOutletId, market } = input;
  const kitchenStaff = SEEDED_AUTH_USERS.kitchenStaffByMarket[market];
  const counterStaff = SEEDED_AUTH_USERS.counterStaffByMarket[market];
  const deliveryStaff = SEEDED_AUTH_USERS.deliveryStaffByMarket[market];

  for (const seedUser of kitchenStaff) {
    const user = await ensureAuthUser(seedUser);
    await ensureOutletMembership({
      userId: user.id,
      outletId: firstOutletId,
      role: "kitchen_staff",
    });
  }

  for (const seedUser of counterStaff) {
    const user = await ensureAuthUser(seedUser);
    await ensureOutletMembership({
      userId: user.id,
      outletId: firstOutletId,
      role: "counter_staff",
    });
  }

  for (const seedUser of deliveryStaff) {
    const user = await ensureAuthUser(seedUser);
    await ensureOutletMembership({
      userId: user.id,
      outletId: firstOutletId,
      role: "delivery_staff",
    });
    await prisma.deliveryPartnerProfile.upsert({
      where: { userId: user.id },
      update: {
        vehicleType: "motorcycle",
        isAvailable: true,
      },
      create: {
        userId: user.id,
        vehicleType: "motorcycle",
        isAvailable: true,
      },
    });
  }

  return {
    kitchenStaff,
    counterStaff,
    deliveryStaff,
  };
}

type PricingRuleSeed = {
  code: string;
  name: string;
  kind: "tax" | "fee" | "donation" | "discount";
  calculationType: "percentage" | "fixed";
  rateBps?: number | null;
  amountMinor?: number | null;
  appliesTo: "items_after_discount" | "delivery_fee";
  isTaxable?: boolean;
  isCustomerOptional?: boolean;
  metadata?: Record<string, unknown>;
};

const PRICING_RULE_SEEDS: Record<"UK" | "IN", PricingRuleSeed[]> = {
  IN: [
    {
      code: "IN_CGST_FOOD",
      name: "CGST 2.5%",
      kind: "tax",
      calculationType: "percentage",
      rateBps: 250,
      appliesTo: "items_after_discount",
    },
    {
      code: "IN_SGST_FOOD",
      name: "SGST 2.5%",
      kind: "tax",
      calculationType: "percentage",
      rateBps: 250,
      appliesTo: "items_after_discount",
    },
    {
      code: "IN_FOOD_BANK_DONATION",
      name: "Food bank donation",
      kind: "donation",
      calculationType: "fixed",
      amountMinor: 500,
      appliesTo: "items_after_discount",
      isCustomerOptional: true,
      metadata: { donation: { allowedAmountsMinor: [500, 1000, 2000] } },
    },
  ],
  UK: [
    {
      code: "UK_VAT_FOOD",
      name: "VAT 20%",
      kind: "tax",
      calculationType: "percentage",
      rateBps: 2000,
      appliesTo: "items_after_discount",
    },
    {
      code: "UK_FOOD_BANK_DONATION",
      name: "Food bank donation",
      kind: "donation",
      calculationType: "fixed",
      amountMinor: 50,
      appliesTo: "items_after_discount",
      isCustomerOptional: true,
      metadata: { donation: { allowedAmountsMinor: [50, 100, 200] } },
    },
  ],
};

async function seedPricingRules(input: {
  market: "UK" | "IN";
  currencyCode: string;
}) {
  const seeds = PRICING_RULE_SEEDS[input.market];
  for (const seed of seeds) {
    const baseData = {
      market: input.market,
      name: seed.name,
      kind: seed.kind,
      calculationType: seed.calculationType,
      rateBps:
        seed.calculationType === "percentage" ? (seed.rateBps ?? null) : null,
      amountMinor:
        seed.calculationType === "fixed" ? (seed.amountMinor ?? null) : null,
      currencyCode: input.currencyCode,
      appliesTo: seed.appliesTo,
      isTaxable: seed.isTaxable ?? false,
      isCustomerOptional: seed.isCustomerOptional ?? false,
      isActive: true,
      ...(seed.metadata
        ? { metadata: seed.metadata as Prisma.InputJsonValue }
        : {}),
    };

    await prisma.pricingRule.upsert({
      where: { market_code: { market: input.market, code: seed.code } },
      update: baseData,
      create: {
        code: seed.code,
        ...baseData,
      },
    });
  }
}

async function main() {
  const market = getMarket();
  const currencyCode = getCurrencyCode(market);
  const outletSeeds = MARKET_OUTLET_SEEDS[market];
  const brandIdByCode = await seedBrands();
  let firstOutletId: string | null = null;
  let firstOutletCode: string | null = null;

  for (const outletSeed of outletSeeds) {
    const outlet = await prisma.outlet.upsert({
      where: { code: outletSeed.code },
      update: {
        name: outletSeed.name,
        market,
        status: "active",
        city: outletSeed.city,
        address: outletSeed.address,
        postalCode: outletSeed.postalCode,
        phone: outletSeed.phone,
        email: outletSeed.email,
        timezone: outletSeed.timezone,
        latitude: outletSeed.latitude,
        longitude: outletSeed.longitude,
        defaultDeliveryRadiusKm: outletSeed.defaultDeliveryRadiusKm,
        operatingHours: DEFAULT_OPERATING_HOURS,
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
        phone: outletSeed.phone,
        email: outletSeed.email,
        timezone: outletSeed.timezone,
        latitude: outletSeed.latitude,
        longitude: outletSeed.longitude,
        defaultDeliveryRadiusKm: outletSeed.defaultDeliveryRadiusKm,
        operatingHours: DEFAULT_OPERATING_HOURS,
        isActive: true,
      },
    });

    await prisma.deliveryZone.upsert({
      where: {
        outletId_code: {
          outletId: outlet.id,
          code: "RADIUS_CORE",
        },
      },
      update: {
        market,
        type: "radius",
        name: `${outletSeed.city} Radius Zone`,
        radiusKm: outletSeed.defaultDeliveryRadiusKm,
        feeMinor: outletSeed.deliveryFeeMinor,
        minimumOrderMinor: outletSeed.minimumOrderMinor,
        estimatedMinutes: outletSeed.estimatedMinutes,
        sortOrder: 0,
        isDefault: true,
        isActive: true,
      },
      create: {
        outletId: outlet.id,
        market,
        type: "radius",
        code: "RADIUS_CORE",
        name: `${outletSeed.city} Radius Zone`,
        radiusKm: outletSeed.defaultDeliveryRadiusKm,
        feeMinor: outletSeed.deliveryFeeMinor,
        minimumOrderMinor: outletSeed.minimumOrderMinor,
        estimatedMinutes: outletSeed.estimatedMinutes,
        sortOrder: 0,
        isDefault: true,
        isActive: true,
      },
    });

    for (const [zoneIndex, postalZone] of outletSeed.postalZones.entries()) {
      await prisma.deliveryZone.upsert({
        where: {
          outletId_code: {
            outletId: outlet.id,
            code: postalZone.code,
          },
        },
        update: {
          market,
          type: "postal_code",
          name: postalZone.name,
          radiusKm: null,
          feeMinor: postalZone.feeMinor ?? outletSeed.deliveryFeeMinor,
          minimumOrderMinor:
            postalZone.minimumOrderMinor ?? outletSeed.minimumOrderMinor,
          estimatedMinutes:
            postalZone.estimatedMinutes ?? outletSeed.estimatedMinutes,
          sortOrder: zoneIndex + 1,
          isDefault: false,
          isActive: true,
        },
        create: {
          outletId: outlet.id,
          market,
          type: "postal_code",
          code: postalZone.code,
          name: postalZone.name,
          radiusKm: null,
          feeMinor: postalZone.feeMinor ?? outletSeed.deliveryFeeMinor,
          minimumOrderMinor:
            postalZone.minimumOrderMinor ?? outletSeed.minimumOrderMinor,
          estimatedMinutes:
            postalZone.estimatedMinutes ?? outletSeed.estimatedMinutes,
          sortOrder: zoneIndex + 1,
          isDefault: false,
          isActive: true,
        },
      });
    }

    await seedOutletCatalog({
      outletId: outlet.id,
      market,
      currencyCode,
      brandIdByCode,
    });

    if (!firstOutletId) {
      firstOutletId = outlet.id;
      firstOutletCode = outlet.code;
    }
  }

  if (!firstOutletId || !firstOutletCode) {
    throw new Error(`No outlet was seeded for market ${market}.`);
  }

  await seedPricingRules({ market, currencyCode });

  const memberships = await ensureMemberships({
    firstOutletId,
    firstOutletCode,
    market,
  });
  const staffUsers = await ensureStaffUsers({ firstOutletId, market });

  console.log(
    `Seed complete for market ${market} with ${outletSeeds.length} outlets and ${BRAND_SEEDS.length} brand kitchens per outlet.`,
  );
  console.log("Seeded auth credentials:");
  console.log(
    `- super admin: ${memberships.superAdminEmail} / ${memberships.superAdminPassword}`,
  );
  console.log(
    `- outlet admin (${memberships.firstOutletCode} only): ${memberships.outletAdminEmail} / ${memberships.outletAdminPassword}`,
  );
  for (const user of staffUsers.kitchenStaff) {
    console.log(`- KDS/kitchen staff: ${user.email} / ${user.password}`);
  }
  for (const user of staffUsers.counterStaff) {
    console.log(`- counter staff: ${user.email} / ${user.password}`);
  }
  for (const user of staffUsers.deliveryStaff) {
    console.log(`- delivery partner: ${user.email} / ${user.password}`);
  }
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
