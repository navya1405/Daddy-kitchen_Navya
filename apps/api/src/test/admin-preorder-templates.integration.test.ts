import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const templateServiceMocks = vi.hoisted(() => ({
  listAdminPreOrderTemplates: vi.fn(),
  createAdminPreOrderTemplate: vi.fn(),
  updateAdminPreOrderTemplate: vi.fn(),
  deactivateAdminPreOrderTemplate: vi.fn(),
  createAdminPreOrderTemplateItem: vi.fn(),
  updateAdminPreOrderTemplateItem: vi.fn(),
  deactivateAdminPreOrderTemplateItem: vi.fn(),
  publishAdminPreOrderTemplate: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/admin/preorder/template.service.js", () => ({
  listAdminPreOrderTemplates: templateServiceMocks.listAdminPreOrderTemplates,
  createAdminPreOrderTemplate:
    templateServiceMocks.createAdminPreOrderTemplate,
  updateAdminPreOrderTemplate:
    templateServiceMocks.updateAdminPreOrderTemplate,
  deactivateAdminPreOrderTemplate:
    templateServiceMocks.deactivateAdminPreOrderTemplate,
  createAdminPreOrderTemplateItem:
    templateServiceMocks.createAdminPreOrderTemplateItem,
  updateAdminPreOrderTemplateItem:
    templateServiceMocks.updateAdminPreOrderTemplateItem,
  deactivateAdminPreOrderTemplateItem:
    templateServiceMocks.deactivateAdminPreOrderTemplateItem,
  publishAdminPreOrderTemplate:
    templateServiceMocks.publishAdminPreOrderTemplate,
}));

describe("admin pre-order template routes", () => {
  const authorization = createAuthorizationContext({
    hasAdminAccess: true,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  });

  const templateId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const template = {
    id: templateId,
    outletId: "33333333-3333-3333-3333-333333333333",
    kitchenId: null,
    kitchenName: null,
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
    itemCount: 0,
    lastPublishedAt: null,
    items: [],
    createdAt: "2026-06-01T00:00:00.000Z",
    updatedAt: "2026-06-01T00:00:00.000Z",
  };

  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    Object.values(templateServiceMocks).forEach((mock) => mock.mockReset());
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      authorization,
    );
  });

  it("lists templates for the requested admin market", async () => {
    templateServiceMocks.listAdminPreOrderTemplates.mockResolvedValue([
      template,
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/preorder/templates")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [template] });
    expect(
      templateServiceMocks.listAdminPreOrderTemplates,
    ).toHaveBeenCalledWith(authorization, expect.any(Object));
  });

  it("creates a template", async () => {
    templateServiceMocks.createAdminPreOrderTemplate.mockResolvedValue(
      template,
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/preorder/templates")
      .send({
        code: "WEEKEND-ROAST",
        name: "Weekend Roast",
        mode: "advance",
        depositType: "percentage",
        depositBasisPoints: 2000,
        advanceCapacity: 40,
        bookingCutoffHoursBefore: 24,
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: template });
    expect(
      templateServiceMocks.createAdminPreOrderTemplate,
    ).toHaveBeenCalledWith(
      authorization,
      expect.objectContaining({ code: "WEEKEND-ROAST", mode: "advance" }),
    );
  });

  it("rejects a create payload with an invalid mode", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/preorder/templates")
      .send({ code: "BAD", name: "Bad", mode: "not_a_mode" });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(
      templateServiceMocks.createAdminPreOrderTemplate,
    ).not.toHaveBeenCalled();
  });

  it("publishes a template to multiple dates", async () => {
    const result = {
      templateId,
      createdCount: 1,
      skippedCount: 1,
      failedCount: 0,
      results: [
        {
          fulfillmentDate: "2026-06-20",
          slotTime: "18:00",
          status: "created",
          slotId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          code: "WEEKEND-ROAST-2026-06-20-1800",
          reason: null,
        },
        {
          fulfillmentDate: "2026-06-27",
          slotTime: "18:00",
          status: "skipped",
          slotId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
          code: "WEEKEND-ROAST-2026-06-27-1800",
          reason: "A slot with this code already exists for this date.",
        },
      ],
    };
    templateServiceMocks.publishAdminPreOrderTemplate.mockResolvedValue(result);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/admin/preorder/templates/${templateId}/publish`)
      .send({
        dates: [
          { fulfillmentDate: "2026-06-20", slotTime: "18:00" },
          { fulfillmentDate: "2026-06-27", slotTime: "18:00" },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: result });
    expect(
      templateServiceMocks.publishAdminPreOrderTemplate,
    ).toHaveBeenCalledWith(
      authorization,
      templateId,
      expect.objectContaining({ dates: expect.any(Array) }),
    );
  });

  it("rejects a publish payload with a malformed slot time", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/admin/preorder/templates/${templateId}/publish`)
      .send({ dates: [{ fulfillmentDate: "2026-06-20", slotTime: "6pm" }] });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(
      templateServiceMocks.publishAdminPreOrderTemplate,
    ).not.toHaveBeenCalled();
  });

  it("rejects a publish payload with no dates", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/admin/preorder/templates/${templateId}/publish`)
      .send({ dates: [] });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("deactivates a template", async () => {
    templateServiceMocks.deactivateAdminPreOrderTemplate.mockResolvedValue({
      ...template,
      isActive: false,
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).delete(
      `/api/v1/admin/preorder/templates/${templateId}`,
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { ...template, isActive: false } });
    expect(
      templateServiceMocks.deactivateAdminPreOrderTemplate,
    ).toHaveBeenCalledWith(authorization, templateId);
  });
});
