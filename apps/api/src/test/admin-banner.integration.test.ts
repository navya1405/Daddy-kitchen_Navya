import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const bannerServiceMocks = vi.hoisted(() => ({
  createAdminBanner: vi.fn(),
  deleteAdminBanner: vi.fn(),
  listAdminBanners: vi.fn(),
  updateAdminBanner: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/admin/banner/banner.service.js", () => ({
  createAdminBanner: bannerServiceMocks.createAdminBanner,
  deleteAdminBanner: bannerServiceMocks.deleteAdminBanner,
  listAdminBanners: bannerServiceMocks.listAdminBanners,
  updateAdminBanner: bannerServiceMocks.updateAdminBanner,
}));

describe("admin banner routes", () => {
  const authorization = createAuthorizationContext({
    hasAdminAccess: true,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  });

  const banner = {
    id: "77777777-7777-4777-8777-777777777777",
    title: "Summer Specials",
    imageUrl: "https://cdn.example.com/uk/public/banner/hero.jpg",
    mobileImageUrl: "https://cdn.example.com/uk/public/banner-mobile/hero.jpg",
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
    bannerServiceMocks.createAdminBanner.mockReset();
    bannerServiceMocks.deleteAdminBanner.mockReset();
    bannerServiceMocks.listAdminBanners.mockReset();
    bannerServiceMocks.updateAdminBanner.mockReset();

    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      authorization,
    );
  });

  it("lists banners for the requested admin market", async () => {
    bannerServiceMocks.listAdminBanners.mockResolvedValue([banner]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/banners")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [banner] });
    expect(bannerServiceMocks.listAdminBanners).toHaveBeenCalledWith(
      authorization,
      "UK",
    );
  });

  it("creates a banner", async () => {
    bannerServiceMocks.createAdminBanner.mockResolvedValue(banner);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/banners")
      .send({
        imageUrl: "https://cdn.example.com/uk/public/banner/hero.jpg",
        mobileImageUrl:
          "https://cdn.example.com/uk/public/banner-mobile/hero.jpg",
        linkUrl: "https://uk.example.com/offers",
        displayOrder: 10,
        isActive: true,
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: banner });
    expect(bannerServiceMocks.createAdminBanner).toHaveBeenCalledWith(
      authorization,
      "UK",
      {
        imageUrl: "https://cdn.example.com/uk/public/banner/hero.jpg",
        mobileImageUrl:
          "https://cdn.example.com/uk/public/banner-mobile/hero.jpg",
        linkUrl: "https://uk.example.com/offers",
        displayOrder: 10,
        isActive: true,
      },
    );
  });

  it("rejects invalid create payloads", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/banners")
      .send({ imageUrl: "not-a-url" });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(bannerServiceMocks.createAdminBanner).not.toHaveBeenCalled();
  });

  it("updates a banner", async () => {
    bannerServiceMocks.updateAdminBanner.mockResolvedValue({
      ...banner,
      isActive: false,
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch("/api/v1/admin/banners/77777777-7777-4777-8777-777777777777")
      .send({ isActive: false });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { ...banner, isActive: false } });
    expect(bannerServiceMocks.updateAdminBanner).toHaveBeenCalledWith(
      authorization,
      "UK",
      "77777777-7777-4777-8777-777777777777",
      { isActive: false },
    );
  });

  it("deletes a banner", async () => {
    bannerServiceMocks.deleteAdminBanner.mockResolvedValue({ success: true });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).delete(
      "/api/v1/admin/banners/77777777-7777-4777-8777-777777777777",
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { success: true } });
    expect(bannerServiceMocks.deleteAdminBanner).toHaveBeenCalledWith(
      authorization,
      "UK",
      "77777777-7777-4777-8777-777777777777",
    );
  });
});
