import { beforeEach, describe, expect, it, vi } from "vitest";

const configMocks = vi.hoisted(() => ({
  readEnv: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  mediaAssetDelete: vi.fn(),
  mediaAssetFindMany: vi.fn(),
}));

const s3Mocks = vi.hoisted(() => ({
  deleteObject: vi.fn(),
}));

const loggerMocks = vi.hoisted(() => ({
  debug: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));

vi.mock("@repo/config", () => ({
  readEnv: configMocks.readEnv,
}));

vi.mock("@repo/db", () => ({
  prisma: {
    mediaAsset: {
      delete: dbMocks.mediaAssetDelete,
      findMany: dbMocks.mediaAssetFindMany,
    },
  },
}));

vi.mock("@/lib/s3.js", () => ({
  deleteObject: s3Mocks.deleteObject,
}));

vi.mock("@/lib/logger.js", () => ({
  logger: loggerMocks,
}));

describe("admin media cleanup", () => {
  beforeEach(() => {
    vi.resetModules();

    configMocks.readEnv.mockReset();
    dbMocks.mediaAssetDelete.mockReset();
    dbMocks.mediaAssetFindMany.mockReset();
    s3Mocks.deleteObject.mockReset();

    configMocks.readEnv.mockReturnValue({
      AWS_S3_BUCKET: "dk-media-development",
    });
  });

  it("skips cleanup when media storage is not configured", async () => {
    configMocks.readEnv.mockReturnValue({ AWS_S3_BUCKET: undefined });

    const { cleanupStaleMediaUploads } = await import(
      "@/modules/admin/media/media-cleanup.js"
    );

    await expect(cleanupStaleMediaUploads()).resolves.toEqual({
      skipped: true,
      scanned: 0,
      deleted: 0,
    });
    expect(dbMocks.mediaAssetFindMany).not.toHaveBeenCalled();
  });

  it("deletes stale pending uploads and their rows", async () => {
    dbMocks.mediaAssetFindMany.mockResolvedValue([
      {
        id: "11111111-1111-1111-1111-111111111111",
        objectKey: "uk/public/menu-item-image/item-1/file-1.jpg",
      },
      {
        id: "22222222-2222-2222-2222-222222222222",
        objectKey: "uk/public/menu-item-image/item-2/file-2.jpg",
      },
    ]);

    const { cleanupStaleMediaUploads } = await import(
      "@/modules/admin/media/media-cleanup.js"
    );

    const now = new Date("2026-04-29T12:00:00.000Z");
    await expect(cleanupStaleMediaUploads(now)).resolves.toEqual({
      skipped: false,
      scanned: 2,
      deleted: 2,
    });

    expect(dbMocks.mediaAssetFindMany).toHaveBeenCalledWith({
      where: {
        uploadedAt: null,
        createdAt: { lt: new Date("2026-04-28T12:00:00.000Z") },
      },
      select: {
        id: true,
        objectKey: true,
      },
      orderBy: { createdAt: "asc" },
    });
    expect(s3Mocks.deleteObject).toHaveBeenNthCalledWith(
      1,
      "dk-media-development",
      "uk/public/menu-item-image/item-1/file-1.jpg",
    );
    expect(s3Mocks.deleteObject).toHaveBeenNthCalledWith(
      2,
      "dk-media-development",
      "uk/public/menu-item-image/item-2/file-2.jpg",
    );
    expect(dbMocks.mediaAssetDelete).toHaveBeenNthCalledWith(1, {
      where: { id: "11111111-1111-1111-1111-111111111111" },
    });
    expect(dbMocks.mediaAssetDelete).toHaveBeenNthCalledWith(2, {
      where: { id: "22222222-2222-2222-2222-222222222222" },
    });
  });
});
