import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const offerServiceMocks = vi.hoisted(() => ({
  createAdminOffer: vi.fn(),
  deleteAdminOffer: vi.fn(),
  listAdminOffers: vi.fn(),
  updateAdminOffer: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/admin/offer/offer.service.js", () => ({
  createAdminOffer: offerServiceMocks.createAdminOffer,
  deleteAdminOffer: offerServiceMocks.deleteAdminOffer,
  listAdminOffers: offerServiceMocks.listAdminOffers,
  updateAdminOffer: offerServiceMocks.updateAdminOffer,
}));

describe("admin offer routes", () => {
  const authorization = createAuthorizationContext({
    hasAdminAccess: true,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  });

  const offer = {
    id: "77777777-7777-4777-8777-777777777777",
    imageUrl: "https://cdn.example.com/uk/public/offer/summer.jpg",
    linkUrl: "https://uk.example.com/offers",
    displayOrder: 10,
    isActive: true,
    market: "UK",
    createdAt: "2026-05-10T10:00:00.000Z",
    updatedAt: "2026-05-10T10:00:00.000Z",
  };

  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    offerServiceMocks.createAdminOffer.mockReset();
    offerServiceMocks.deleteAdminOffer.mockReset();
    offerServiceMocks.listAdminOffers.mockReset();
    offerServiceMocks.updateAdminOffer.mockReset();

    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      authorization,
    );
  });

  it("lists offers for the requested admin market", async () => {
    offerServiceMocks.listAdminOffers.mockResolvedValue([offer]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/offers")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [offer] });
    expect(offerServiceMocks.listAdminOffers).toHaveBeenCalledWith(
      authorization,
      "UK",
    );
  });

  it("creates an offer", async () => {
    offerServiceMocks.createAdminOffer.mockResolvedValue(offer);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).post("/api/v1/admin/offers").send({
      imageUrl: "https://cdn.example.com/uk/public/offer/summer.jpg",
      linkUrl: "https://uk.example.com/offers",
      displayOrder: 10,
      isActive: true,
    });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: offer });
    expect(offerServiceMocks.createAdminOffer).toHaveBeenCalledWith(
      authorization,
      "UK",
      {
        imageUrl: "https://cdn.example.com/uk/public/offer/summer.jpg",
        linkUrl: "https://uk.example.com/offers",
        displayOrder: 10,
        isActive: true,
      },
    );
  });

  it("rejects invalid create payloads", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/offers")
      .send({ imageUrl: "not-a-url" });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(offerServiceMocks.createAdminOffer).not.toHaveBeenCalled();
  });

  it("updates an offer", async () => {
    offerServiceMocks.updateAdminOffer.mockResolvedValue({
      ...offer,
      isActive: false,
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch("/api/v1/admin/offers/77777777-7777-4777-8777-777777777777")
      .send({ isActive: false });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { ...offer, isActive: false } });
    expect(offerServiceMocks.updateAdminOffer).toHaveBeenCalledWith(
      authorization,
      "UK",
      "77777777-7777-4777-8777-777777777777",
      { isActive: false },
    );
  });

  it("deletes an offer", async () => {
    offerServiceMocks.deleteAdminOffer.mockResolvedValue({ success: true });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).delete(
      "/api/v1/admin/offers/77777777-7777-4777-8777-777777777777",
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { success: true } });
    expect(offerServiceMocks.deleteAdminOffer).toHaveBeenCalledWith(
      authorization,
      "UK",
      "77777777-7777-4777-8777-777777777777",
    );
  });
});
