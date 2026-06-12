import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const serviceMocks = vi.hoisted(() => ({
  listPricingRules: vi.fn(),
  createPricingRule: vi.fn(),
  updatePricingRule: vi.fn(),
  deactivatePricingRule: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/superadmin/pricing/pricing.service.js", () => ({
  listPricingRules: serviceMocks.listPricingRules,
  createPricingRule: serviceMocks.createPricingRule,
  updatePricingRule: serviceMocks.updatePricingRule,
  deactivatePricingRule: serviceMocks.deactivatePricingRule,
}));

vi.mock("@repo/db", () => ({
  runWithPrismaContext: (_ctx: unknown, callback: () => unknown) => callback(),
  runWithPrismaUser: (_user: unknown, callback: () => unknown) => callback(),
  prisma: {},
  Prisma: { DbNull: Symbol("DbNull") },
}));

const superAdmin = createAuthorizationContext({
  hasAdminAccess: true,
  hasSuperAdminAccess: true,
  isGlobalSuperAdmin: true,
});

const outletAdmin = createAuthorizationContext({
  hasAdminAccess: true,
  hasSuperAdminAccess: false,
  isGlobalSuperAdmin: false,
});

const sampleRule = {
  id: "11111111-1111-4111-8111-111111111111",
  market: "IN",
  code: "IN_CGST_FOOD",
  name: "CGST 2.5%",
  kind: "tax",
  calculationType: "percentage",
  rateBps: 250,
  amountMinor: null,
  currencyCode: "INR",
  appliesTo: "items_after_discount",
  isTaxable: false,
  isCustomerOptional: false,
  isActive: true,
  effectiveFrom: "2026-01-01T00:00:00.000Z",
  effectiveTo: null,
  metadata: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("superadmin pricing rules routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    Object.values(serviceMocks).forEach((mock) => mock.mockReset());
    authorizationMocks.readAuthorizationContext.mockResolvedValue(superAdmin);
  });

  it("rejects users without super admin access", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(outletAdmin);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/pricing-rules")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(403);
    expect(serviceMocks.listPricingRules).not.toHaveBeenCalled();
  });

  it("lists pricing rules for the request market", async () => {
    serviceMocks.listPricingRules.mockResolvedValue([sampleRule]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/pricing-rules")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [sampleRule] });
    expect(serviceMocks.listPricingRules).toHaveBeenCalledWith("IN");
  });

  it("creates a pricing rule", async () => {
    serviceMocks.createPricingRule.mockResolvedValue(sampleRule);

    const body = {
      code: "IN_CGST_FOOD",
      name: "CGST 2.5%",
      kind: "tax",
      calculationType: "percentage",
      rateBps: 250,
      currencyCode: "INR",
      appliesTo: "items_after_discount",
    };

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/superadmin/pricing-rules")
      .set("x-dk-market", "IN")
      .send(body);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: sampleRule });
    expect(serviceMocks.createPricingRule).toHaveBeenCalledWith("IN", body);
  });

  it("rejects a percentage rule without rateBps", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/superadmin/pricing-rules")
      .set("x-dk-market", "IN")
      .send({
        code: "IN_CGST_FOOD",
        name: "CGST",
        kind: "tax",
        calculationType: "percentage",
        currencyCode: "INR",
        appliesTo: "items_after_discount",
      });

    expect(response.status).toBe(422);
    expect(serviceMocks.createPricingRule).not.toHaveBeenCalled();
  });

  it("rejects a customer-optional non-donation rule", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/superadmin/pricing-rules")
      .set("x-dk-market", "IN")
      .send({
        code: "WEIRD_FEE",
        name: "Weird",
        kind: "fee",
        calculationType: "fixed",
        amountMinor: 100,
        currencyCode: "INR",
        appliesTo: "items_after_discount",
        isCustomerOptional: true,
      });

    expect(response.status).toBe(422);
    expect(serviceMocks.createPricingRule).not.toHaveBeenCalled();
  });

  it("updates a pricing rule", async () => {
    const updated = { ...sampleRule, rateBps: 300, name: "CGST 3.0%" };
    serviceMocks.updatePricingRule.mockResolvedValue(updated);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch(`/api/v1/superadmin/pricing-rules/${sampleRule.id}`)
      .set("x-dk-market", "IN")
      .send({ rateBps: 300, name: "CGST 3.0%" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: updated });
    expect(serviceMocks.updatePricingRule).toHaveBeenCalledWith(sampleRule.id, {
      rateBps: 300,
      name: "CGST 3.0%",
    });
  });

  it("deactivates a pricing rule", async () => {
    serviceMocks.deactivatePricingRule.mockResolvedValue({
      ...sampleRule,
      isActive: false,
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/superadmin/pricing-rules/${sampleRule.id}/deactivate`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data.isActive).toBe(false);
    expect(serviceMocks.deactivatePricingRule).toHaveBeenCalledWith(
      sampleRule.id,
    );
  });
});
