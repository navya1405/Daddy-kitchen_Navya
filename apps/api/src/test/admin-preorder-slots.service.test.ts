import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const dbMocks = vi.hoisted(() => ({
  slotFindMany: vi.fn(),
  slotCount: vi.fn(),
  preOrderGroupBy: vi.fn(),
}));

vi.mock("@repo/db", () => ({
  Prisma: {},
  prisma: {
    preOrderSlot: {
      findMany: dbMocks.slotFindMany,
      count: dbMocks.slotCount,
    },
    preOrder: { groupBy: dbMocks.preOrderGroupBy },
  },
}));

const outletId = "33333333-3333-3333-3333-333333333333";

const authorization = createAuthorizationContext({
  hasAdminAccess: true,
  hasSuperAdminAccess: false,
  isGlobalSuperAdmin: false,
  accessibleOutlets: [
    { id: outletId, code: "LDN-01", name: "London Outlet", city: "London" },
  ],
});

/** Minimal slot row shaped like the service's Prisma include. */
function slotRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "slot-1",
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
    advanceCapacity: 40,
    payLaterCapacity: 10,
    isActive: true,
    createdAt: new Date("2026-06-01T00:00:00.000Z"),
    updatedAt: new Date("2026-06-01T00:00:00.000Z"),
    kitchen: null,
    items: [],
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetModules();
  Object.values(dbMocks).forEach((mock) => mock.mockReset());
  dbMocks.preOrderGroupBy.mockResolvedValue([]);
});

describe("listAdminPreOrderSlots booking counts", () => {
  it("wires live booking counts and remaining-by-mode onto each slot", async () => {
    dbMocks.slotFindMany.mockResolvedValue([slotRow()]);
    dbMocks.preOrderGroupBy.mockResolvedValue([
      {
        slotId: "slot-1",
        mode: "advance",
        _count: { _all: 9 },
        _sum: { advanceDueMinor: 4500 },
      },
      {
        slotId: "slot-1",
        mode: "pay_later",
        _count: { _all: 3 },
        _sum: { advanceDueMinor: 0 },
      },
    ]);

    const { listAdminPreOrderSlots } = await import(
      "@/modules/admin/preorder/preorder.service.js"
    );

    const [slot] = await listAdminPreOrderSlots(authorization, {
      includeInactive: false,
    });

    expect(slot).toMatchObject({
      advanceBooked: 9,
      payLaterBooked: 3,
      remainingAdvanceSlots: 31,
      remainingPayLaterSlots: 7,
    });
  });

  it("reports null remaining for uncapped modes and zero bookings when none exist", async () => {
    dbMocks.slotFindMany.mockResolvedValue([
      slotRow({ advanceCapacity: null, payLaterCapacity: null }),
    ]);

    const { listAdminPreOrderSlots } = await import(
      "@/modules/admin/preorder/preorder.service.js"
    );

    const [slot] = await listAdminPreOrderSlots(authorization, {
      includeInactive: false,
    });

    expect(slot).toMatchObject({
      advanceBooked: 0,
      payLaterBooked: 0,
      remainingAdvanceSlots: null,
      remainingPayLaterSlots: null,
    });
    // No slot ids with capacity to count against still issues no wasted query
    // only when there are no slots; here there is a slot, so groupBy runs once.
    expect(dbMocks.preOrderGroupBy).toHaveBeenCalledTimes(1);
  });
});

describe("getAdminPreOrderDashboard", () => {
  it("computes fill rate, advance revenue, and resolves market currency", async () => {
    dbMocks.slotFindMany.mockResolvedValue([
      slotRow(),
      slotRow({
        id: "slot-2",
        code: "BRUNCH-2026-06-22-1100",
        name: "Brunch",
        advanceCapacity: null,
        payLaterCapacity: null,
      }),
    ]);
    dbMocks.slotCount.mockResolvedValue(5);
    dbMocks.preOrderGroupBy.mockResolvedValue([
      {
        slotId: "slot-1",
        mode: "advance",
        _count: { _all: 25 },
        _sum: { advanceDueMinor: 12500 },
      },
      {
        slotId: "slot-2",
        mode: "pay_later",
        _count: { _all: 4 },
        _sum: { advanceDueMinor: 0 },
      },
    ]);

    const { getAdminPreOrderDashboard } = await import(
      "@/modules/admin/preorder/preorder.service.js"
    );

    const dashboard = await getAdminPreOrderDashboard(authorization, "UK", {});

    expect(dashboard.currencyCode).toBe("GBP");
    expect(dashboard.upcomingSlotCount).toBe(5);
    expect(dashboard.totalAdvanceRevenueMinor).toBe(12500);

    // slot-1: 25 booked of (40 + 10) capacity -> 50%.
    expect(dashboard.slots[0]).toMatchObject({
      id: "slot-1",
      totalBooked: 25,
      totalCapacity: 50,
      fillPercent: 50,
      advanceRevenueMinor: 12500,
    });
    // slot-2: uncapped -> null fill rate.
    expect(dashboard.slots[1]).toMatchObject({
      id: "slot-2",
      totalCapacity: null,
      fillPercent: null,
    });
  });

  it("returns an empty snapshot when no upcoming slots exist", async () => {
    dbMocks.slotFindMany.mockResolvedValue([]);
    dbMocks.slotCount.mockResolvedValue(0);

    const { getAdminPreOrderDashboard } = await import(
      "@/modules/admin/preorder/preorder.service.js"
    );

    const dashboard = await getAdminPreOrderDashboard(authorization, "IN", {});

    expect(dashboard).toMatchObject({
      currencyCode: "INR",
      upcomingSlotCount: 0,
      totalAdvanceRevenueMinor: 0,
      slots: [],
    });
    // No slot ids -> no booking-count query issued.
    expect(dbMocks.preOrderGroupBy).not.toHaveBeenCalled();
  });
});
