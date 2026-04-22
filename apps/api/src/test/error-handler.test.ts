import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";

import { errorHandler } from "@/middleware/error-handler.js";

function createErrorApp(error: Error) {
  const app = express();

  app.get("/boom", () => {
    throw error;
  });

  app.use(errorHandler);

  return app;
}

function createPrismaError(
  name: string,
  extras: Record<string, unknown> = {},
) {
  return Object.assign(new Error("prisma failure"), {
    name,
    ...extras,
  });
}

describe("error handler prisma mapping", () => {
  it("maps unique constraint violations to 409 conflicts", async () => {
    const response = await request(
      createErrorApp(
        createPrismaError("PrismaClientKnownRequestError", {
          code: "P2002",
          meta: {
            target: ["email"],
          },
        }),
      ),
    ).get("/boom");

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: "CONFLICT",
        message: "Unique constraint violation.",
        details: [{ code: "P2002", target: "email" }],
      },
    });
  });

  it("maps foreign key violations to 409 conflicts", async () => {
    const response = await request(
      createErrorApp(
        createPrismaError("PrismaClientKnownRequestError", {
          code: "P2003",
          meta: {
            field_name: "outletId",
          },
        }),
      ),
    ).get("/boom");

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: "CONFLICT",
        message: "Database constraint violation.",
        details: [{ code: "P2003", target: "outletId" }],
      },
    });
  });

  it("maps pool timeouts to 503 service unavailable", async () => {
    const response = await request(
      createErrorApp(
        createPrismaError("PrismaClientKnownRequestError", {
          code: "P2024",
        }),
      ),
    ).get("/boom");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      error: {
        code: "DATABASE_UNAVAILABLE",
        message: "Database connection pool is exhausted.",
        details: [{ code: "P2024" }],
      },
    });
  });

  it("maps prisma validation errors to 422 responses", async () => {
    const response = await request(
      createErrorApp(createPrismaError("PrismaClientValidationError")),
    ).get("/boom");

    expect(response.status).toBe(422);
    expect(response.body).toEqual({
      error: {
        code: "DATABASE_VALIDATION_ERROR",
        message: "Database query validation failed.",
        details: [{ type: "PrismaClientValidationError" }],
      },
    });
  });

  it("maps prisma initialization errors to 503 responses", async () => {
    const response = await request(
      createErrorApp(createPrismaError("PrismaClientInitializationError")),
    ).get("/boom");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      error: {
        code: "DATABASE_UNAVAILABLE",
        message: "Database connection is unavailable.",
        details: [{ type: "PrismaClientInitializationError" }],
      },
    });
  });
});
