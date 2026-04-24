import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const configMocks = vi.hoisted(() => ({
  readEnv: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  brandFindFirst: vi.fn(),
  customerFeedbackFindFirst: vi.fn(),
  mediaAssetCreate: vi.fn(),
  mediaAssetFindUnique: vi.fn(),
  mediaAssetUpdate: vi.fn(),
  menuItemFindFirst: vi.fn(),
  outletBannerFindFirst: vi.fn(),
}));

const s3Mocks = vi.hoisted(() => ({
  createPresignedPutUrl: vi.fn(),
  deleteObject: vi.fn(),
  headObject: vi.fn(),
}));

vi.mock("@repo/config", () => ({
  readEnv: configMocks.readEnv,
}));

vi.mock("@repo/db", () => ({
  prisma: {
    brand: {
      findFirst: dbMocks.brandFindFirst,
    },
    customerFeedback: {
      findFirst: dbMocks.customerFeedbackFindFirst,
    },
    mediaAsset: {
      create: dbMocks.mediaAssetCreate,
      findUnique: dbMocks.mediaAssetFindUnique,
      update: dbMocks.mediaAssetUpdate,
    },
    menuItem: {
      findFirst: dbMocks.menuItemFindFirst,
    },
    outletBanner: {
      findFirst: dbMocks.outletBannerFindFirst,
    },
  },
}));

vi.mock("@/lib/s3.js", () => ({
  createPresignedPutUrl: s3Mocks.createPresignedPutUrl,
  deleteObject: s3Mocks.deleteObject,
  headObject: s3Mocks.headObject,
}));

describe("admin media service", () => {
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

  beforeEach(() => {
    vi.resetModules();

    configMocks.readEnv.mockReset();
    dbMocks.brandFindFirst.mockReset();
    dbMocks.customerFeedbackFindFirst.mockReset();
    dbMocks.mediaAssetCreate.mockReset();
    dbMocks.mediaAssetFindUnique.mockReset();
    dbMocks.mediaAssetUpdate.mockReset();
    dbMocks.menuItemFindFirst.mockReset();
    dbMocks.outletBannerFindFirst.mockReset();
    s3Mocks.createPresignedPutUrl.mockReset();
    s3Mocks.deleteObject.mockReset();
    s3Mocks.headObject.mockReset();

    configMocks.readEnv.mockReturnValue({
      AWS_S3_BUCKET: "dk-media-development",
      AWS_S3_REGION: "eu-west-2",
      CDN_BASE_URL: "https://cdn.example.com",
    });
  });

  it("returns 503 when media storage is not configured", async () => {
    configMocks.readEnv.mockReturnValue({
      AWS_S3_BUCKET: undefined,
      AWS_S3_REGION: "eu-west-2",
      CDN_BASE_URL: "https://cdn.example.com",
    });

    const { createAdminPresignedUpload } = await import(
      "@/modules/admin/media/media.service.js"
    );

    await expect(
      createAdminPresignedUpload(authorization, "UK", {
        fileName: "burger.jpg",
        mimeType: "image/jpeg",
        target: "menu_item_image",
        entityId: "44444444-4444-4444-4444-444444444444",
      }),
    ).rejects.toMatchObject({
      statusCode: 503,
      code: "MEDIA_STORAGE_UNAVAILABLE",
    });
  });

  it("creates a presigned upload contract and pending media row", async () => {
    dbMocks.menuItemFindFirst.mockResolvedValue({
      id: "44444444-4444-4444-4444-444444444444",
    });
    s3Mocks.createPresignedPutUrl.mockResolvedValue(
      "https://uploads.example.com/presigned",
    );

    const { createAdminPresignedUpload } = await import(
      "@/modules/admin/media/media.service.js"
    );

    const result = await createAdminPresignedUpload(authorization, "UK", {
      fileName: "burger.JPG",
      mimeType: "image/jpeg",
      target: "menu_item_image",
      entityId: "44444444-4444-4444-4444-444444444444",
    });

    expect(result.uploadUrl).toBe("https://uploads.example.com/presigned");
    expect(result.expiresInSeconds).toBe(300);
    expect(result.maxSizeBytes).toBe(5 * 1024 * 1024);
    expect(result.objectKey).toMatch(
      /^uk\/public\/menu-item-image\/44444444-4444-4444-4444-444444444444\/.+\.jpg$/,
    );
    expect(result.cdnUrl).toBe(`https://cdn.example.com/${result.objectKey}`);
    expect(s3Mocks.createPresignedPutUrl).toHaveBeenCalledWith(
      "dk-media-development",
      result.objectKey,
      "image/jpeg",
      5 * 1024 * 1024,
      300,
    );
    expect(dbMocks.mediaAssetCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        market: "UK",
        target: "menu_item_image",
        entityId: "44444444-4444-4444-4444-444444444444",
        objectKey: result.objectKey,
        cdnUrl: result.cdnUrl,
        fileName: "burger.JPG",
        mimeType: "image/jpeg",
        isPublic: true,
        uploadedByUserId: authorization.user.id,
      }),
    });
  });

  it("returns 409 when confirm cannot find the uploaded object", async () => {
    dbMocks.mediaAssetFindUnique.mockResolvedValue({
      id: "77777777-7777-7777-7777-777777777777",
      market: "UK",
      target: "menu_item_image",
      entityId: "44444444-4444-4444-4444-444444444444",
      objectKey:
        "uk/public/menu-item-image/44444444-4444-4444-4444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      cdnUrl:
        "https://cdn.example.com/uk/public/menu-item-image/44444444-4444-4444-4444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      fileName: "burger.jpg",
      mimeType: "image/jpeg",
      sizeBytes: null,
      isPublic: true,
      uploadedAt: null,
      createdAt: new Date("2026-04-23T09:58:00.000Z"),
      updatedAt: new Date("2026-04-23T09:58:00.000Z"),
      uploadedByUserId: authorization.user.id,
    });
    s3Mocks.headObject.mockResolvedValue(null);

    const { confirmAdminMediaUpload } = await import(
      "@/modules/admin/media/media.service.js"
    );

    await expect(
      confirmAdminMediaUpload(authorization, "UK", {
        objectKey:
          "uk/public/menu-item-image/44444444-4444-4444-4444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "CONFLICT",
    });
  });

  it("confirms a completed upload and returns the media asset DTO", async () => {
    dbMocks.mediaAssetFindUnique.mockResolvedValue({
      id: "77777777-7777-7777-7777-777777777777",
      market: "UK",
      target: "menu_item_image",
      entityId: "44444444-4444-4444-4444-444444444444",
      objectKey:
        "uk/public/menu-item-image/44444444-4444-4444-4444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      cdnUrl:
        "https://cdn.example.com/uk/public/menu-item-image/44444444-4444-4444-4444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      fileName: "burger.jpg",
      mimeType: "image/jpeg",
      sizeBytes: null,
      isPublic: true,
      uploadedAt: null,
      createdAt: new Date("2026-04-23T09:58:00.000Z"),
      updatedAt: new Date("2026-04-23T09:58:00.000Z"),
      uploadedByUserId: authorization.user.id,
    });
    s3Mocks.headObject.mockResolvedValue({
      contentLength: 204800,
      contentType: "image/jpeg",
    });
    dbMocks.mediaAssetUpdate.mockResolvedValue({
      id: "77777777-7777-7777-7777-777777777777",
      market: "UK",
      target: "menu_item_image",
      entityId: "44444444-4444-4444-4444-444444444444",
      objectKey:
        "uk/public/menu-item-image/44444444-4444-4444-4444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      cdnUrl:
        "https://cdn.example.com/uk/public/menu-item-image/44444444-4444-4444-4444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      fileName: "burger.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 204800,
      isPublic: true,
      uploadedAt: new Date("2026-04-23T10:00:00.000Z"),
      createdAt: new Date("2026-04-23T09:58:00.000Z"),
      updatedAt: new Date("2026-04-23T10:00:00.000Z"),
      uploadedByUserId: authorization.user.id,
    });

    const { confirmAdminMediaUpload } = await import(
      "@/modules/admin/media/media.service.js"
    );

    const result = await confirmAdminMediaUpload(authorization, "UK", {
      objectKey:
        "uk/public/menu-item-image/44444444-4444-4444-4444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
    });

    expect(dbMocks.mediaAssetUpdate).toHaveBeenCalledWith({
      where: { id: "77777777-7777-7777-7777-777777777777" },
      data: {
        uploadedAt: expect.any(Date),
        sizeBytes: 204800,
        mimeType: "image/jpeg",
      },
    });
    expect(result).toEqual({
      id: "77777777-7777-7777-7777-777777777777",
      market: "UK",
      target: "menu_item_image",
      entityId: "44444444-4444-4444-4444-444444444444",
      objectKey:
        "uk/public/menu-item-image/44444444-4444-4444-4444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      cdnUrl:
        "https://cdn.example.com/uk/public/menu-item-image/44444444-4444-4444-4444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      fileName: "burger.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 204800,
      isPublic: true,
      uploadedAt: "2026-04-23T10:00:00.000Z",
      createdAt: "2026-04-23T09:58:00.000Z",
    });
  });
});
