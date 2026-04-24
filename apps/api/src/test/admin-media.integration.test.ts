import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const mediaServiceMocks = vi.hoisted(() => ({
  confirmAdminMediaUpload: vi.fn(),
  createAdminPresignedUpload: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/admin/media/media.service.js", () => ({
  confirmAdminMediaUpload: mediaServiceMocks.confirmAdminMediaUpload,
  createAdminPresignedUpload: mediaServiceMocks.createAdminPresignedUpload,
}));

describe("admin media routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    mediaServiceMocks.confirmAdminMediaUpload.mockReset();
    mediaServiceMocks.createAdminPresignedUpload.mockReset();

    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext({
        hasAdminAccess: true,
        hasSuperAdminAccess: false,
        isGlobalSuperAdmin: false,
      }),
    );
  });

  it("returns a validation envelope for invalid presigned upload payloads", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/media/presigned-upload")
      .send({});

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(mediaServiceMocks.createAdminPresignedUpload).not.toHaveBeenCalled();
  });

  it("returns a validation envelope for invalid confirm payloads", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/media/confirm")
      .send({});

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(mediaServiceMocks.confirmAdminMediaUpload).not.toHaveBeenCalled();
  });

  it("returns the presigned upload contract for valid admin uploads", async () => {
    const authorization = createAuthorizationContext({
      hasAdminAccess: true,
      hasSuperAdminAccess: false,
      isGlobalSuperAdmin: false,
    });
    const presignedUpload = {
      uploadUrl: "https://uploads.example.com/presigned",
      objectKey:
        "in/public/menu-item-image/44444444-4444-4444-8444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      cdnUrl:
        "https://cdn.example.com/in/public/menu-item-image/44444444-4444-4444-8444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      expiresInSeconds: 300,
      maxSizeBytes: 5 * 1024 * 1024,
    };

    authorizationMocks.readAuthorizationContext.mockResolvedValue(authorization);
    mediaServiceMocks.createAdminPresignedUpload.mockResolvedValue(presignedUpload);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/media/presigned-upload")
      .set("x-dk-market", "IN")
      .send({
        fileName: "burger.jpg",
        mimeType: "image/jpeg",
        target: "menu_item_image",
        entityId: "44444444-4444-4444-8444-444444444444",
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: presignedUpload });
    expect(mediaServiceMocks.createAdminPresignedUpload).toHaveBeenCalledWith(
      authorization,
        "IN",
      {
        fileName: "burger.jpg",
        mimeType: "image/jpeg",
        target: "menu_item_image",
        entityId: "44444444-4444-4444-8444-444444444444",
      },
    );
  });

  it("returns the confirmed media asset DTO", async () => {
    const authorization = createAuthorizationContext({
      hasAdminAccess: true,
      hasSuperAdminAccess: false,
      isGlobalSuperAdmin: false,
    });
    const asset = {
      id: "77777777-7777-7777-7777-777777777777",
      market: "UK",
      target: "menu_item_image",
      entityId: "44444444-4444-4444-8444-444444444444",
      objectKey:
        "uk/public/menu-item-image/44444444-4444-4444-8444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      cdnUrl:
        "https://cdn.example.com/uk/public/menu-item-image/44444444-4444-4444-8444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      fileName: "burger.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 204800,
      isPublic: true,
      uploadedAt: "2026-04-23T10:00:00.000Z",
      createdAt: "2026-04-23T09:58:00.000Z",
    };

    authorizationMocks.readAuthorizationContext.mockResolvedValue(authorization);
    mediaServiceMocks.confirmAdminMediaUpload.mockResolvedValue(asset);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/media/confirm")
      .send({
        objectKey:
          "uk/public/menu-item-image/44444444-4444-4444-8444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: asset });
    expect(mediaServiceMocks.confirmAdminMediaUpload).toHaveBeenCalledWith(
      authorization,
      "UK",
      {
        objectKey:
          "uk/public/menu-item-image/44444444-4444-4444-8444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      },
    );
  });
});
