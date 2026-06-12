import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const dependencyMocks = vi.hoisted(() => ({
  getDependencySnapshot: vi.fn(),
}));

function createDependencySnapshot(options?: {
  stopping?: boolean;
  databaseStatus?: "unknown" | "ready" | "failed" | "unconfigured";
  databaseMessage?: string | null;
}) {
  const checkedAt = "2026-04-16T00:00:00.000Z";

  return {
    startedAt: checkedAt,
    stopping: options?.stopping ?? false,
    database: {
      name: "database",
      required: true,
      status: options?.databaseStatus ?? "ready",
      checkedAt,
      message: options?.databaseMessage ?? null,
    },
    mediaStorage: {
      name: "mediaStorage",
      required: false,
      status: "unconfigured",
      checkedAt,
      message: "AWS_S3_BUCKET is not configured; media uploads are disabled.",
    },
    cloudFrontSigning: {
      name: "cloudFrontSigning",
      required: false,
      status: "unconfigured",
      checkedAt,
      message:
        "CF_KEY_PAIR_ID and CF_PRIVATE_KEY are not configured; private media downloads are disabled.",
    },
  };
}

vi.mock("@/bootstrap/dependencies.js", () => ({
  getDependencySnapshot: dependencyMocks.getDependencySnapshot,
}));

describe("health endpoints", () => {
  beforeEach(() => {
    vi.resetModules();
    dependencyMocks.getDependencySnapshot.mockReset();
  });

  it("returns a liveness payload from /livez", async () => {
    const { createApp } = await import("@/app.js");

    const response = await request(createApp()).get("/api/v1/livez");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        status: "ok",
      },
    });
  });

  it("returns 200 from /readyz when required dependencies are ready", async () => {
    dependencyMocks.getDependencySnapshot.mockResolvedValue(
      createDependencySnapshot(),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get("/api/v1/readyz");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        status: "ok",
        ready: true,
        dependencies: [
          {
            name: "database",
            required: true,
            status: "ready",
            checkedAt: "2026-04-16T00:00:00.000Z",
            message: null,
          },
          {
            name: "mediaStorage",
            required: false,
            status: "unconfigured",
            checkedAt: "2026-04-16T00:00:00.000Z",
            message:
              "AWS_S3_BUCKET is not configured; media uploads are disabled.",
          },
          {
            name: "cloudFrontSigning",
            required: false,
            status: "unconfigured",
            checkedAt: "2026-04-16T00:00:00.000Z",
            message:
              "CF_KEY_PAIR_ID and CF_PRIVATE_KEY are not configured; private media downloads are disabled.",
          },
        ],
      },
    });
  });

  it("returns operator-facing health details from /health", async () => {
    dependencyMocks.getDependencySnapshot.mockResolvedValue(
      createDependencySnapshot(),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/health")
      .set("x-dk-market", "IN")
      .set("x-request-id", "req-health-123");

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      app: "daddys-kitchen-api-test",
      stage: "development",
      market: "IN",
      requestId: "req-health-123",
      stopping: false,
      dependencies: [
        {
          name: "database",
          required: true,
          status: "ready",
          checkedAt: "2026-04-16T00:00:00.000Z",
          message: null,
        },
        {
          name: "mediaStorage",
          required: false,
          status: "unconfigured",
          checkedAt: "2026-04-16T00:00:00.000Z",
          message:
            "AWS_S3_BUCKET is not configured; media uploads are disabled.",
        },
        {
          name: "cloudFrontSigning",
          required: false,
          status: "unconfigured",
          checkedAt: "2026-04-16T00:00:00.000Z",
          message:
            "CF_KEY_PAIR_ID and CF_PRIVATE_KEY are not configured; private media downloads are disabled.",
        },
      ],
    });
    expect(typeof response.body.data.timestamp).toBe("string");
    expect(typeof response.body.data.uptimeSeconds).toBe("number");
  });

  it("returns 503 from /readyz when required dependencies are not ready", async () => {
    dependencyMocks.getDependencySnapshot.mockResolvedValue(
      createDependencySnapshot({
        stopping: true,
        databaseStatus: "failed",
        databaseMessage: "database unavailable",
      }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get("/api/v1/readyz");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      data: {
        status: "degraded",
        ready: false,
        dependencies: [
          {
            name: "database",
            required: true,
            status: "failed",
            checkedAt: "2026-04-16T00:00:00.000Z",
            message: "database unavailable",
          },
          {
            name: "mediaStorage",
            required: false,
            status: "unconfigured",
            checkedAt: "2026-04-16T00:00:00.000Z",
            message:
              "AWS_S3_BUCKET is not configured; media uploads are disabled.",
          },
          {
            name: "cloudFrontSigning",
            required: false,
            status: "unconfigured",
            checkedAt: "2026-04-16T00:00:00.000Z",
            message:
              "CF_KEY_PAIR_ID and CF_PRIVATE_KEY are not configured; private media downloads are disabled.",
          },
        ],
      },
    });
  });
});
