import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const configMocks = vi.hoisted(() => ({
  readEnv: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  brandFindFirst: vi.fn(),
  customerFeedbackFindFirst: vi.fn(),
  mediaAssetCreate: vi.fn(),
  mediaAssetDelete: vi.fn(),
  mediaAssetFindUnique: vi.fn(),
  mediaAssetUpdate: vi.fn(),
  menuItemFindFirst: vi.fn(),
  outletBannerFindFirst: vi.fn(),
}));

const s3Mocks = vi.hoisted(() => ({
  createPresignedGetUrl: vi.fn(),
  createPresignedPutUrl: vi.fn(),
  createSignedCloudFrontUrl: vi.fn(),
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
      delete: dbMocks.mediaAssetDelete,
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
  createPresignedGetUrl: s3Mocks.createPresignedGetUrl,
  createPresignedPutUrl: s3Mocks.createPresignedPutUrl,
  createSignedCloudFrontUrl: s3Mocks.createSignedCloudFrontUrl,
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
    dbMocks.mediaAssetDelete.mockReset();
    dbMocks.mediaAssetFindUnique.mockReset();
    dbMocks.mediaAssetUpdate.mockReset();
    dbMocks.menuItemFindFirst.mockReset();
    dbMocks.outletBannerFindFirst.mockReset();
    s3Mocks.createPresignedGetUrl.mockReset();
    s3Mocks.createPresignedPutUrl.mockReset();
    s3Mocks.createSignedCloudFrontUrl.mockReset();
    s3Mocks.deleteObject.mockReset();
    s3Mocks.headObject.mockReset();

    configMocks.readEnv.mockReturnValue({
      AWS_S3_BUCKET: "dk-media-development",
      AWS_S3_REGION: "eu-west-2",
      CDN_BASE_URL: "https://cdn.example.com",
      CF_KEY_PAIR_ID: "K123456789",
      CF_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\ntest\\n-----END PRIVATE KEY-----",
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

  it("creates a private presigned upload contract with date-scoped keys", async () => {
    s3Mocks.createPresignedPutUrl.mockResolvedValue(
      "https://uploads.example.com/private-presigned",
    );

    const { createAdminPresignedUpload } = await import(
      "@/modules/admin/media/media.service.js"
    );

    const result = await createAdminPresignedUpload(authorization, "UK", {
      fileName: "daily-export.csv",
      mimeType: "text/csv",
      target: "export",
    });

    expect(result.uploadUrl).toBe(
      "https://uploads.example.com/private-presigned",
    );
    expect(result.expiresInSeconds).toBe(300);
    expect(result.maxSizeBytes).toBe(50 * 1024 * 1024);
    expect(result.objectKey).toMatch(
      /^uk\/private\/export\/\d{4}-\d{2}-\d{2}\/.+\.csv$/,
    );
    expect(result.cdnUrl).toBe(`https://cdn.example.com/${result.objectKey}`);
    expect(dbMocks.menuItemFindFirst).not.toHaveBeenCalled();
    expect(s3Mocks.createPresignedPutUrl).toHaveBeenCalledWith(
      "dk-media-development",
      result.objectKey,
      "text/csv",
      50 * 1024 * 1024,
      300,
    );
    expect(dbMocks.mediaAssetCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        market: "UK",
        target: "export",
        entityId: null,
        objectKey: result.objectKey,
        cdnUrl: result.cdnUrl,
        fileName: "daily-export.csv",
        mimeType: "text/csv",
        isPublic: false,
        uploadedByUserId: authorization.user.id,
      }),
    });
  });

  it("rejects invalid MIME types for private upload targets", async () => {
    const { createAdminPresignedUpload } = await import(
      "@/modules/admin/media/media.service.js"
    );

    await expect(
      createAdminPresignedUpload(authorization, "UK", {
        fileName: "invoice.csv",
        mimeType: "text/csv",
        target: "invoice",
      }),
    ).rejects.toMatchObject({
      statusCode: 422,
      code: "MEDIA_MIME_TYPE_INVALID",
    });

    expect(s3Mocks.createPresignedPutUrl).not.toHaveBeenCalled();
    expect(dbMocks.mediaAssetCreate).not.toHaveBeenCalled();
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

  it("deletes objects whose confirmed MIME type is invalid", async () => {
    dbMocks.mediaAssetFindUnique.mockResolvedValue({
      id: "88888888-8888-8888-8888-888888888888",
      market: "UK",
      target: "invoice",
      entityId: null,
      objectKey:
        "uk/private/invoice/2026-04-23/550e8400-e29b-41d4-a716-446655440000.pdf",
      cdnUrl:
        "https://cdn.example.com/uk/private/invoice/2026-04-23/550e8400-e29b-41d4-a716-446655440000.pdf",
      fileName: "invoice.pdf",
      mimeType: "application/pdf",
      sizeBytes: null,
      isPublic: false,
      uploadedAt: null,
      createdAt: new Date("2026-04-23T09:58:00.000Z"),
      updatedAt: new Date("2026-04-23T09:58:00.000Z"),
      uploadedByUserId: authorization.user.id,
    });
    s3Mocks.headObject.mockResolvedValue({
      contentLength: 204800,
      contentType: "text/csv",
    });

    const { confirmAdminMediaUpload } = await import(
      "@/modules/admin/media/media.service.js"
    );

    await expect(
      confirmAdminMediaUpload(authorization, "UK", {
        objectKey:
          "uk/private/invoice/2026-04-23/550e8400-e29b-41d4-a716-446655440000.pdf",
      }),
    ).rejects.toMatchObject({
      statusCode: 422,
      code: "MEDIA_MIME_TYPE_INVALID",
    });

    expect(s3Mocks.deleteObject).toHaveBeenCalledWith(
      "dk-media-development",
      "uk/private/invoice/2026-04-23/550e8400-e29b-41d4-a716-446655440000.pdf",
    );
    expect(dbMocks.mediaAssetUpdate).not.toHaveBeenCalled();
  });

  it("deletes an accessible media asset and its object", async () => {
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
      sizeBytes: 204800,
      isPublic: true,
      uploadedAt: new Date("2026-04-23T10:00:00.000Z"),
      createdAt: new Date("2026-04-23T09:58:00.000Z"),
      updatedAt: new Date("2026-04-23T10:00:00.000Z"),
      uploadedByUserId: authorization.user.id,
    });

    const { deleteAdminMediaAsset } = await import(
      "@/modules/admin/media/media.service.js"
    );

    await expect(
      deleteAdminMediaAsset(
        authorization,
        "UK",
        "77777777-7777-7777-7777-777777777777",
      ),
    ).resolves.toEqual({ success: true });

    expect(s3Mocks.deleteObject).toHaveBeenCalledWith(
      "dk-media-development",
      "uk/public/menu-item-image/44444444-4444-4444-4444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
    );
    expect(dbMocks.mediaAssetDelete).toHaveBeenCalledWith({
      where: { id: "77777777-7777-7777-7777-777777777777" },
    });
  });

  it("returns a signed CloudFront download URL for private media assets", async () => {
    dbMocks.mediaAssetFindUnique.mockResolvedValue({
      id: "88888888-8888-8888-8888-888888888888",
      market: "UK",
      target: "invoice",
      entityId: null,
      objectKey:
        "uk/private/invoice/order-123/550e8400-e29b-41d4-a716-446655440000.pdf",
      cdnUrl:
        "https://cdn.example.com/uk/private/invoice/order-123/550e8400-e29b-41d4-a716-446655440000.pdf",
      fileName: "invoice.pdf",
      mimeType: "application/pdf",
      sizeBytes: 204800,
      isPublic: false,
      uploadedAt: new Date("2026-04-23T10:00:00.000Z"),
      createdAt: new Date("2026-04-23T09:58:00.000Z"),
      updatedAt: new Date("2026-04-23T10:00:00.000Z"),
      uploadedByUserId: authorization.user.id,
    });
    s3Mocks.createSignedCloudFrontUrl.mockReturnValue(
      "https://cdn.example.com/private-download?Expires=60&Signature=test&Key-Pair-Id=K123456789",
    );

    const { getAdminMediaDownload } = await import(
      "@/modules/admin/media/media.service.js"
    );

    await expect(
      getAdminMediaDownload(authorization, "UK", {
        key: "uk/private/invoice/order-123/550e8400-e29b-41d4-a716-446655440000.pdf",
      }),
    ).resolves.toEqual({
      downloadUrl:
        "https://cdn.example.com/private-download?Expires=60&Signature=test&Key-Pair-Id=K123456789",
      expiresInSeconds: 60,
    });

    expect(s3Mocks.createSignedCloudFrontUrl).toHaveBeenCalledWith(
      "https://cdn.example.com/uk/private/invoice/order-123/550e8400-e29b-41d4-a716-446655440000.pdf",
      "K123456789",
      "-----BEGIN PRIVATE KEY-----\\ntest\\n-----END PRIVATE KEY-----",
      60,
    );
    expect(s3Mocks.createPresignedGetUrl).not.toHaveBeenCalled();
  });

  it("returns 503 when CloudFront signing is not configured", async () => {
    configMocks.readEnv.mockReturnValue({
      AWS_S3_BUCKET: "dk-media-development",
      AWS_S3_REGION: "eu-west-2",
      CDN_BASE_URL: "https://cdn.example.com",
      CF_KEY_PAIR_ID: undefined,
      CF_PRIVATE_KEY: undefined,
    });
    dbMocks.mediaAssetFindUnique.mockResolvedValue({
      id: "88888888-8888-8888-8888-888888888888",
      market: "UK",
      target: "invoice",
      entityId: null,
      objectKey:
        "uk/private/invoice/order-123/550e8400-e29b-41d4-a716-446655440000.pdf",
      cdnUrl:
        "https://cdn.example.com/uk/private/invoice/order-123/550e8400-e29b-41d4-a716-446655440000.pdf",
      fileName: "invoice.pdf",
      mimeType: "application/pdf",
      sizeBytes: 204800,
      isPublic: false,
      uploadedAt: new Date("2026-04-23T10:00:00.000Z"),
      createdAt: new Date("2026-04-23T09:58:00.000Z"),
      updatedAt: new Date("2026-04-23T10:00:00.000Z"),
      uploadedByUserId: authorization.user.id,
    });

    const { getAdminMediaDownload } = await import(
      "@/modules/admin/media/media.service.js"
    );

    await expect(
      getAdminMediaDownload(authorization, "UK", {
        key: "uk/private/invoice/order-123/550e8400-e29b-41d4-a716-446655440000.pdf",
      }),
    ).rejects.toMatchObject({
      statusCode: 503,
      code: "MEDIA_CDN_SIGNING_UNAVAILABLE",
    });

    expect(s3Mocks.createSignedCloudFrontUrl).not.toHaveBeenCalled();
    expect(s3Mocks.createPresignedGetUrl).not.toHaveBeenCalled();
  });

  it("returns 503 when CloudFront key pair id is a PEM key", async () => {
    configMocks.readEnv.mockReturnValue({
      AWS_S3_BUCKET: "dk-media-development",
      AWS_S3_REGION: "eu-west-2",
      CDN_BASE_URL: "https://cdn.example.com",
      CF_KEY_PAIR_ID: "-----BEGIN PUBLIC KEY-----\ntest\n-----END PUBLIC KEY-----",
      CF_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\ntest\n-----END PRIVATE KEY-----",
    });
    dbMocks.mediaAssetFindUnique.mockResolvedValue({
      id: "88888888-8888-8888-8888-888888888888",
      market: "UK",
      target: "invoice",
      entityId: null,
      objectKey:
        "uk/private/invoice/order-123/550e8400-e29b-41d4-a716-446655440000.pdf",
      cdnUrl:
        "https://cdn.example.com/uk/private/invoice/order-123/550e8400-e29b-41d4-a716-446655440000.pdf",
      fileName: "invoice.pdf",
      mimeType: "application/pdf",
      sizeBytes: 204800,
      isPublic: false,
      uploadedAt: new Date("2026-04-23T10:00:00.000Z"),
      createdAt: new Date("2026-04-23T09:58:00.000Z"),
      updatedAt: new Date("2026-04-23T10:00:00.000Z"),
      uploadedByUserId: authorization.user.id,
    });

    const { getAdminMediaDownload } = await import(
      "@/modules/admin/media/media.service.js"
    );

    await expect(
      getAdminMediaDownload(authorization, "UK", {
        key: "uk/private/invoice/order-123/550e8400-e29b-41d4-a716-446655440000.pdf",
      }),
    ).rejects.toMatchObject({
      statusCode: 503,
      code: "MEDIA_CDN_SIGNING_INVALID",
    });

    expect(s3Mocks.createSignedCloudFrontUrl).not.toHaveBeenCalled();
    expect(s3Mocks.createPresignedGetUrl).not.toHaveBeenCalled();
  });

  it("rejects signed download requests for public media assets", async () => {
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
      sizeBytes: 204800,
      isPublic: true,
      uploadedAt: new Date("2026-04-23T10:00:00.000Z"),
      createdAt: new Date("2026-04-23T09:58:00.000Z"),
      updatedAt: new Date("2026-04-23T10:00:00.000Z"),
      uploadedByUserId: authorization.user.id,
    });

    const { getAdminMediaDownload } = await import(
      "@/modules/admin/media/media.service.js"
    );

    await expect(
      getAdminMediaDownload(authorization, "UK", {
        key: "uk/public/menu-item-image/44444444-4444-4444-4444-444444444444/550e8400-e29b-41d4-a716-446655440000.jpg",
      }),
    ).rejects.toMatchObject({
      statusCode: 422,
      code: "MEDIA_DOWNLOAD_NOT_REQUIRED",
    });
    expect(s3Mocks.createPresignedGetUrl).not.toHaveBeenCalled();
    expect(s3Mocks.createSignedCloudFrontUrl).not.toHaveBeenCalled();
  });
});
