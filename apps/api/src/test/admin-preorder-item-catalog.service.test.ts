import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const dbMocks = vi.hoisted(() => ({
  // template path
  templateFindFirst: vi.fn(),
  templateFindUniqueOrThrow: vi.fn(),
  templateItemFindUnique: vi.fn(),
  templateItemCreate: vi.fn(),
  // slot path
  slotFindFirst: vi.fn(),
  slotFindUniqueOrThrow: vi.fn(),
  slotItemFindUnique: vi.fn(),
  slotItemCreate: vi.fn(),
  preOrderGroupBy: vi.fn(),
  // shared
  menuItemFindFirst: vi.fn(),
  menuItemUpdate: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("@repo/db", () => ({
  Prisma: {},
  prisma: {
    $transaction: dbMocks.transaction,
    preOrderTemplate: {
      findFirst: dbMocks.templateFindFirst,
      findUniqueOrThrow: dbMocks.templateFindUniqueOrThrow,
    },
    preOrderTemplateItem: {
      findUnique: dbMocks.templateItemFindUnique,
      create: dbMocks.templateItemCreate,
    },
    preOrderSlot: {
      findFirst: dbMocks.slotFindFirst,
      findUniqueOrThrow: dbMocks.slotFindUniqueOrThrow,
    },
    preOrderSlotItem: {
      findUnique: dbMocks.slotItemFindUnique,
      create: dbMocks.slotItemCreate,
    },
    preOrder: { groupBy: dbMocks.preOrderGroupBy },
    menuItem: {
      findFirst: dbMocks.menuItemFindFirst,
      update: dbMocks.menuItemUpdate,
    },
  },
}));

const outletId = "33333333-3333-3333-3333-333333333333";
const templateId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const slotId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const menuItemId = "11111111-1111-4111-8111-111111111111";

const authorization = createAuthorizationContext({
  hasAdminAccess: true,
  hasSuperAdminAccess: false,
  isGlobalSuperAdmin: false,
  accessibleOutlets: [
    { id: outletId, code: "LDN-01", name: "London Outlet", city: "London" },
  ],
});

// Template default mode is "advance", so an item added with "inherit" should
// advertise "advance" in the catalog.
const templateRow = {
  id: templateId,
  outletId,
  kitchenId: null,
  code: "WEEKEND-ROAST",
  name: "Weekend Roast",
  mode: "advance",
  depositType: null,
  depositValueMinor: null,
  depositBasisPoints: null,
  advanceCapacity: null,
  payLaterCapacity: null,
  bookingCutoffHoursBefore: null,
  amendmentCutoffHoursBefore: null,
  cancellationWindowHours: null,
  isActive: true,
  createdAt: new Date("2026-06-01T00:00:00.000Z"),
  updatedAt: new Date("2026-06-01T00:00:00.000Z"),
  kitchen: null,
  items: [],
  publishedSlots: [],
};

const slotRow = {
  id: slotId,
  outletId,
  kitchenId: null,
  code: "ROAST-2026-06-21-1800",
  name: "Sunday Roast",
  templateId: null,
  fulfillmentDate: new Date("2026-06-21T00:00:00.000Z"),
  slotTime: "18:00",
  orderCutoffAt: null,
  amendmentCutoffAt: null,
  cancellationWindowHours: null,
  advanceCapacity: null,
  payLaterCapacity: null,
  isActive: true,
  createdAt: new Date("2026-06-01T00:00:00.000Z"),
  updatedAt: new Date("2026-06-01T00:00:00.000Z"),
  kitchen: null,
  items: [],
};

beforeEach(() => {
  vi.resetModules();
  Object.values(dbMocks).forEach((mock) => mock.mockReset());

  dbMocks.transaction.mockResolvedValue([]);
  dbMocks.menuItemFindFirst.mockResolvedValue({
    id: menuItemId,
    kitchenId: null,
    category: { id: "cat-1" },
  });
  dbMocks.menuItemUpdate.mockReturnValue({ __op: "menuItem.update" });

  // template path defaults
  dbMocks.templateFindFirst.mockResolvedValue(templateRow);
  dbMocks.templateFindUniqueOrThrow.mockResolvedValue(templateRow);
  dbMocks.templateItemFindUnique.mockResolvedValue(null);
  dbMocks.templateItemCreate.mockReturnValue({ __op: "templateItem.create" });

  // slot path defaults
  dbMocks.slotFindFirst.mockResolvedValue(slotRow);
  dbMocks.slotFindUniqueOrThrow.mockResolvedValue(slotRow);
  dbMocks.slotItemFindUnique.mockResolvedValue(null);
  dbMocks.slotItemCreate.mockReturnValue({ __op: "slotItem.create" });
  dbMocks.preOrderGroupBy.mockResolvedValue([]);
});

describe("createAdminPreOrderTemplateItem catalog onboarding", () => {
  it("sets isPreOrderOnly + resolves inherit mode for 'preorder_only'", async () => {
    const { createAdminPreOrderTemplateItem } = await import(
      "@/modules/admin/preorder/template.service.js"
    );

    await createAdminPreOrderTemplateItem(authorization, templateId, {
      menuItemId,
      mode: null, // inherit -> resolves to template default "advance"
      catalogAvailability: "preorder_only",
    });

    expect(dbMocks.menuItemUpdate).toHaveBeenCalledWith({
      where: { id: menuItemId },
      data: { isPreOrderOnly: true, preOrderMode: "advance" },
    });
    expect(dbMocks.transaction).toHaveBeenCalledTimes(1);
  });

  it("keeps the item in delivery for 'preorder_and_delivery' with explicit mode", async () => {
    const { createAdminPreOrderTemplateItem } = await import(
      "@/modules/admin/preorder/template.service.js"
    );

    await createAdminPreOrderTemplateItem(authorization, templateId, {
      menuItemId,
      mode: "both",
      catalogAvailability: "preorder_and_delivery",
    });

    expect(dbMocks.menuItemUpdate).toHaveBeenCalledWith({
      where: { id: menuItemId },
      data: { isPreOrderOnly: false, preOrderMode: "both" },
    });
  });

  it("leaves the MenuItem untouched when no availability is given", async () => {
    const { createAdminPreOrderTemplateItem } = await import(
      "@/modules/admin/preorder/template.service.js"
    );

    await createAdminPreOrderTemplateItem(authorization, templateId, {
      menuItemId,
      mode: "advance",
    });

    expect(dbMocks.menuItemUpdate).not.toHaveBeenCalled();
    expect(dbMocks.transaction).toHaveBeenCalledTimes(1);
  });
});

describe("createAdminPreOrderSlotItem catalog onboarding", () => {
  it("flips the global flag from the slot picker using the concrete mode", async () => {
    const { createAdminPreOrderSlotItem } = await import(
      "@/modules/admin/preorder/preorder.service.js"
    );

    await createAdminPreOrderSlotItem(authorization, slotId, {
      menuItemId,
      mode: "advance",
      catalogAvailability: "preorder_only",
    });

    expect(dbMocks.menuItemUpdate).toHaveBeenCalledWith({
      where: { id: menuItemId },
      data: { isPreOrderOnly: true, preOrderMode: "advance" },
    });
    expect(dbMocks.transaction).toHaveBeenCalledTimes(1);
  });

  it("leaves the MenuItem untouched when no availability is given", async () => {
    const { createAdminPreOrderSlotItem } = await import(
      "@/modules/admin/preorder/preorder.service.js"
    );

    await createAdminPreOrderSlotItem(authorization, slotId, {
      menuItemId,
      mode: "advance",
    });

    expect(dbMocks.menuItemUpdate).not.toHaveBeenCalled();
  });
});
