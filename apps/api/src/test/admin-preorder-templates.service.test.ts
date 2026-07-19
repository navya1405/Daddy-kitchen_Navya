import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const dbMocks = vi.hoisted(() => ({
  templateFindFirst: vi.fn(),
  outletFindUniqueOrThrow: vi.fn(),
  slotFindMany: vi.fn(),
  slotCreate: vi.fn(),
}));

vi.mock("@repo/db", () => ({
  // The service only uses Prisma.PrismaClientKnownRequestError for the P2002
  // race branch; a lightweight stand-in keeps the mock self-contained.
  Prisma: {
    PrismaClientKnownRequestError: class extends Error {
      code: string;
      constructor(message: string, opts: { code: string }) {
        super(message);
        this.code = opts.code;
      }
    },
  },
  prisma: {
    preOrderTemplate: { findFirst: dbMocks.templateFindFirst },
    outlet: { findUniqueOrThrow: dbMocks.outletFindUniqueOrThrow },
    preOrderSlot: {
      findMany: dbMocks.slotFindMany,
      create: dbMocks.slotCreate,
    },
  },
}));

describe("publishAdminPreOrderTemplate", () => {
  const authorization = createAuthorizationContext({
    hasAdminAccess: true,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
    accessibleOutlets: [
      {
        id: "33333333-3333-3333-3333-333333333333",
        code: "LDN-01",
        name: "London Outlet",
        city: "London",
      },
    ],
  });
  const outletId = "33333333-3333-3333-3333-333333333333";
  const templateId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

  // Template default deposit is a 20% (2000bps) advance deposit. One item
  // inherits it (null deposit), the other overrides with a fixed £5 deposit.
  const template = {
    id: templateId,
    outletId,
    kitchenId: null,
    code: "WEEKEND-ROAST",
    name: "Weekend Roast",
    mode: "advance",
    depositType: "percentage",
    depositValueMinor: null,
    depositBasisPoints: 2000,
    advanceCapacity: 40,
    payLaterCapacity: null,
    bookingCutoffHoursBefore: 24,
    amendmentCutoffHoursBefore: 12,
    cancellationWindowHours: 48,
    isActive: true,
    items: [
      {
        id: "item-inherit",
        menuItemId: "11111111-1111-4111-8111-111111111111",
        mode: null,
        depositType: null,
        depositValueMinor: null,
        depositBasisPoints: null,
        isActive: true,
      },
      {
        id: "item-override",
        menuItemId: "22222222-2222-4222-8222-222222222222",
        mode: "pay_later",
        depositType: "fixed_amount",
        depositValueMinor: 500,
        depositBasisPoints: null,
        isActive: true,
      },
      {
        id: "item-inactive",
        menuItemId: "44444444-4444-4444-8444-444444444444",
        mode: null,
        depositType: null,
        depositValueMinor: null,
        depositBasisPoints: null,
        isActive: false,
      },
    ],
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-01T00:00:00.000Z"));
    vi.resetModules();
    Object.values(dbMocks).forEach((mock) => mock.mockReset());
    dbMocks.templateFindFirst.mockResolvedValue(template);
    dbMocks.outletFindUniqueOrThrow.mockResolvedValue({
      timezone: "Asia/Kolkata",
    });
    dbMocks.slotFindMany.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("creates a slot per date with timezone-resolved cutoffs, slot time, and resolved items", async () => {
    dbMocks.slotCreate.mockResolvedValue({ id: "slot-1" });

    const { publishAdminPreOrderTemplate } = await import(
      "@/modules/admin/preorder/template.service.js"
    );

    const result = await publishAdminPreOrderTemplate(authorization, templateId, {
      dates: [{ fulfillmentDate: "2026-06-20", slotTime: "18:00" }],
    });

    expect(result.createdCount).toBe(1);
    expect(result.skippedCount).toBe(0);
    expect(result.failedCount).toBe(0);
    expect(result.results[0]).toMatchObject({
      status: "created",
      slotId: "slot-1",
      code: "WEEKEND-ROAST-2026-06-20-1800",
    });

    expect(dbMocks.slotCreate).toHaveBeenCalledTimes(1);
    const data = dbMocks.slotCreate.mock.calls[0]![0].data;

    // 18:00 IST (UTC+5:30) == 12:30 UTC; booking cutoff 24h before that.
    expect(data.slotTime).toBe("18:00");
    expect(data.orderCutoffAt.toISOString()).toBe("2026-06-19T12:30:00.000Z");
    expect(data.amendmentCutoffAt.toISOString()).toBe(
      "2026-06-20T00:30:00.000Z",
    );
    expect(data.templateId).toBe(templateId);
    expect(data.cancellationWindowHours).toBe(48);
    expect(data.advanceCapacity).toBe(40);

    // Only active items, with deposit/mode inheritance resolved.
    expect(data.items.create).toEqual([
      {
        menuItemId: "11111111-1111-4111-8111-111111111111",
        mode: "advance",
        depositType: "percentage",
        depositValueMinor: null,
        depositBasisPoints: 2000,
        isActive: true,
      },
      {
        menuItemId: "22222222-2222-4222-8222-222222222222",
        mode: "pay_later",
        depositType: "fixed_amount",
        depositValueMinor: 500,
        depositBasisPoints: null,
        isActive: true,
      },
    ]);
  });

  it("skips a date whose code already exists and reports it", async () => {
    dbMocks.slotFindMany.mockResolvedValue([
      { id: "existing-slot", code: "WEEKEND-ROAST-2026-06-27-1800" },
    ]);
    dbMocks.slotCreate.mockResolvedValue({ id: "slot-new" });

    const { publishAdminPreOrderTemplate } = await import(
      "@/modules/admin/preorder/template.service.js"
    );

    const result = await publishAdminPreOrderTemplate(authorization, templateId, {
      dates: [
        { fulfillmentDate: "2026-06-20", slotTime: "18:00" },
        { fulfillmentDate: "2026-06-27", slotTime: "18:00" },
      ],
    });

    expect(result.createdCount).toBe(1);
    expect(result.skippedCount).toBe(1);
    expect(dbMocks.slotCreate).toHaveBeenCalledTimes(1);
    const skipped = result.results.find((r) => r.status === "skipped");
    expect(skipped).toMatchObject({
      slotId: "existing-slot",
      code: "WEEKEND-ROAST-2026-06-27-1800",
    });
  });

  it("applies per-date capacity and cutoff overrides", async () => {
    dbMocks.slotCreate.mockResolvedValue({ id: "slot-1" });

    const { publishAdminPreOrderTemplate } = await import(
      "@/modules/admin/preorder/template.service.js"
    );

    await publishAdminPreOrderTemplate(authorization, templateId, {
      dates: [
        {
          fulfillmentDate: "2026-06-20",
          slotTime: "18:00",
          overrides: { advanceCapacity: 10, bookingCutoffHoursBefore: 48 },
        },
      ],
    });

    const data = dbMocks.slotCreate.mock.calls[0]![0].data;
    expect(data.advanceCapacity).toBe(10);
    // 48h before 12:30 UTC on the 20th -> 12:30 UTC on the 18th.
    expect(data.orderCutoffAt.toISOString()).toBe("2026-06-18T12:30:00.000Z");
    // Untouched override falls back to the template default.
    expect(data.cancellationWindowHours).toBe(48);
  });

  it("treats a lost P2002 race as skipped, not failed", async () => {
    const { Prisma } = await import("@repo/db");
    dbMocks.slotCreate.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("dup", {
        code: "P2002",
        clientVersion: "7",
      }),
    );

    const { publishAdminPreOrderTemplate } = await import(
      "@/modules/admin/preorder/template.service.js"
    );

    const result = await publishAdminPreOrderTemplate(authorization, templateId, {
      dates: [{ fulfillmentDate: "2026-06-20", slotTime: "18:00" }],
    });

    expect(result.skippedCount).toBe(1);
    expect(result.failedCount).toBe(0);
  });

  it("rejects publishing an inactive template", async () => {
    dbMocks.templateFindFirst.mockResolvedValue({
      ...template,
      isActive: false,
    });

    const { publishAdminPreOrderTemplate } = await import(
      "@/modules/admin/preorder/template.service.js"
    );

    await expect(
      publishAdminPreOrderTemplate(authorization, templateId, {
        dates: [{ fulfillmentDate: "2026-06-20", slotTime: "18:00" }],
      }),
    ).rejects.toThrow(/inactive/i);
    expect(dbMocks.slotCreate).not.toHaveBeenCalled();
  });

  it("rejects a template not owned by the admin outlet", async () => {
    dbMocks.templateFindFirst.mockResolvedValue(null);

    const { publishAdminPreOrderTemplate } = await import(
      "@/modules/admin/preorder/template.service.js"
    );

    await expect(
      publishAdminPreOrderTemplate(authorization, templateId, {
        dates: [{ fulfillmentDate: "2026-06-20", slotTime: "18:00" }],
      }),
    ).rejects.toThrow(/not found/i);
  });
});
