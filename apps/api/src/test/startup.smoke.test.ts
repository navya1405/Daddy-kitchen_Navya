import express from "express";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const dependencyMocks = vi.hoisted(() => ({
  logOperationalConfig: vi.fn(),
  startDatabaseWatchdog: vi.fn(),
  verifyRequiredDependencies: vi.fn(),
}));

vi.mock("@/bootstrap/dependencies.js", () => ({
  logOperationalConfig: dependencyMocks.logOperationalConfig,
  startDatabaseWatchdog: dependencyMocks.startDatabaseWatchdog,
  verifyRequiredDependencies: dependencyMocks.verifyRequiredDependencies,
}));

describe("startup smoke tests", () => {
  beforeEach(() => {
    vi.resetModules();
    dependencyMocks.logOperationalConfig.mockReset();
    dependencyMocks.startDatabaseWatchdog.mockReset();
    dependencyMocks.verifyRequiredDependencies.mockReset();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
  });

  it("verifies required dependencies before accepting traffic", async () => {
    dependencyMocks.verifyRequiredDependencies.mockResolvedValue(undefined);

    const { startServer } = await import("@/bootstrap/start.js");
    const app = express();

    app.get("/smoke", (_req, res) => {
      res.status(204).end();
    });

    const server = await startServer(app, {
      appName: "daddys-kitchen-api-test",
      apiPort: 0,
      apiBasePath: "/api/v1",
      nodeEnv: "test",
      corsOrigins: [],
      runtime: {
        appName: "daddys-kitchen-api-test",
        stage: "development",
        nodeEnv: "test",
        webPort: 3000,
        apiPort: 0,
        apiBasePath: "/api/v1",
        publicAppUrl: "http://localhost:3000",
        publicApiUrl: "http://localhost:3001",
        market: {
          market: "UK",
          currency: "GBP",
          taxMode: "VAT",
          paymentProvider: "stripe",
          addressCodeMode: "postcode",
          locale: "en-GB",
          timezone: "Europe/London",
          publicDomain: "uk.daddyskitchen.localhost",
          publicUrl: "http://uk.daddyskitchen.localhost:3000",
        },
        auth: {
          tokenTtlMinutes: 480,
          kdsTokenTtlMinutes: 240,
        },
        notifications: {
          email: {
            configured: false,
            host: null,
            port: 587,
            secure: false,
            from: null,
            replyTo: null,
          },
        },
        env: {
          NODE_ENV: "test",
          LOG_LEVEL: "silent",
          APP_STAGE: "development",
          APP_MARKET: "UK",
          DEFAULT_MARKET: "UK",
          APP_NAME: "daddys-kitchen-api-test",
          WEB_PORT: 3000,
          API_PORT: 0,
          API_BASE_PATH: "/api/v1",
          PUBLIC_APP_URL: "http://localhost:3000",
          PUBLIC_API_URL: "http://localhost:3001",
          UK_PUBLIC_DOMAIN: "uk.daddyskitchen.localhost",
          IN_PUBLIC_DOMAIN: "in.daddyskitchen.localhost",
          UK_PUBLIC_URL: "http://uk.daddyskitchen.localhost:3000",
          IN_PUBLIC_URL: "http://in.daddyskitchen.localhost:3000",
          DATABASE_URL:
            "postgresql://postgres:postgres@localhost:5432/daddys_kitchen_test",
          BETTER_AUTH_SECRET: "test-better-auth-secret-32-characters",
          BETTER_AUTH_URL: "http://localhost:3000",
          JWT_ACCESS_SECRET: "test-jwt-access-secret",
          AUTH_TOKEN_TTL_MINUTES: 480,
          KDS_TOKEN_TTL_MINUTES: 240,
          AWS_S3_REGION: "eu-west-2",
          SMTP_PORT: 587,
          SMTP_SECURE: false,
          UK_SOFT_DELETE_PURGE_DAYS: 90,
          IN_SOFT_DELETE_PURGE_DAYS: 90,
          UK_USER_ANONYMIZE_DAYS: 30,
          IN_USER_ANONYMIZE_DAYS: 30,
        },
      },
    });

    try {
      const address = server.address();

      if (!address || typeof address === "string") {
        throw new Error("Expected an ephemeral server address.");
      }

      const response = await fetch(`http://127.0.0.1:${address.port}/smoke`);

      expect(response.status).toBe(204);
      expect(dependencyMocks.logOperationalConfig).toHaveBeenCalledTimes(1);
      expect(dependencyMocks.verifyRequiredDependencies).toHaveBeenCalledTimes(
        1,
      );
      expect(dependencyMocks.startDatabaseWatchdog).not.toHaveBeenCalled();
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    }
  });

  it("refuses to start when a required dependency check fails", async () => {
    dependencyMocks.verifyRequiredDependencies.mockRejectedValue(
      new Error("database unavailable"),
    );

    const { startServer } = await import("@/bootstrap/start.js");
    const app = express();

    await expect(
      startServer(app, {
        appName: "daddys-kitchen-api-test",
        apiPort: 0,
        apiBasePath: "/api/v1",
        nodeEnv: "test",
        corsOrigins: [],
        runtime: {
          appName: "daddys-kitchen-api-test",
          stage: "development",
          nodeEnv: "test",
          webPort: 3000,
          apiPort: 0,
          apiBasePath: "/api/v1",
          publicAppUrl: "http://localhost:3000",
          publicApiUrl: "http://localhost:3001",
          market: {
            market: "UK",
            currency: "GBP",
            taxMode: "VAT",
            paymentProvider: "stripe",
            addressCodeMode: "postcode",
            locale: "en-GB",
            timezone: "Europe/London",
            publicDomain: "uk.daddyskitchen.localhost",
            publicUrl: "http://uk.daddyskitchen.localhost:3000",
          },
          auth: {
            tokenTtlMinutes: 480,
            kdsTokenTtlMinutes: 240,
          },
          notifications: {
            email: {
              configured: false,
              host: null,
              port: 587,
              secure: false,
              from: null,
              replyTo: null,
            },
          },
          env: {
            NODE_ENV: "test",
            LOG_LEVEL: "silent",
            APP_STAGE: "development",
            APP_MARKET: "UK",
            DEFAULT_MARKET: "UK",
            APP_NAME: "daddys-kitchen-api-test",
            WEB_PORT: 3000,
            API_PORT: 0,
            API_BASE_PATH: "/api/v1",
            PUBLIC_APP_URL: "http://localhost:3000",
            PUBLIC_API_URL: "http://localhost:3001",
            UK_PUBLIC_DOMAIN: "uk.daddyskitchen.localhost",
            IN_PUBLIC_DOMAIN: "in.daddyskitchen.localhost",
            UK_PUBLIC_URL: "http://uk.daddyskitchen.localhost:3000",
            IN_PUBLIC_URL: "http://in.daddyskitchen.localhost:3000",
            DATABASE_URL:
              "postgresql://postgres:postgres@localhost:5432/daddys_kitchen_test",
            BETTER_AUTH_SECRET: "test-better-auth-secret-32-characters",
            BETTER_AUTH_URL: "http://localhost:3000",
            JWT_ACCESS_SECRET: "test-jwt-access-secret",
            AUTH_TOKEN_TTL_MINUTES: 480,
            KDS_TOKEN_TTL_MINUTES: 240,
            AWS_S3_REGION: "eu-west-2",
            SMTP_PORT: 587,
            SMTP_SECURE: false,
            UK_SOFT_DELETE_PURGE_DAYS: 90,
            IN_SOFT_DELETE_PURGE_DAYS: 90,
            UK_USER_ANONYMIZE_DAYS: 30,
            IN_USER_ANONYMIZE_DAYS: 30,
          },
        },
      }),
    ).rejects.toThrow("database unavailable");
  });
});
