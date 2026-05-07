import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import request from "supertest";
import { describe, expect, it } from "vitest";

const immutableDeletePaths = [
  "/api/v1/orders/11111111-1111-4111-8111-111111111111",
  "/api/v1/orders/11111111-1111-4111-8111-111111111111/items/22222222-2222-4222-8222-222222222222",
  "/api/v1/orders/11111111-1111-4111-8111-111111111111/status-logs/33333333-3333-4333-8333-333333333333",
  "/api/v1/orders/11111111-1111-4111-8111-111111111111/amendments/44444444-4444-4444-8444-444444444444",
  "/api/v1/payments/55555555-5555-4555-8555-555555555555",
  "/api/v1/refunds/66666666-6666-4666-8666-666666666666",
  "/api/v1/gift-card-ledger/77777777-7777-4777-8777-777777777777",
  "/api/v1/promo-usages/88888888-8888-4888-8888-888888888888",
  "/api/v1/pre-order-slots/99999999-9999-4999-8999-999999999999",
];

const immutableDelegateNames = [
  "order",
  "orderItem",
  "orderStatusLog",
  "orderAmendment",
  "payment",
  "refund",
  "giftCardLedger",
  "promoUsage",
  "preOrderSlot",
  "preOrderSlotItem",
] as const;

describe("Tier A delete enforcement", () => {
  it.each(immutableDeletePaths)(
    "does not expose DELETE %s",
    async (routePath) => {
      const { createApp } = await import("@/app.js");
      const response = await request(createApp()).delete(routePath);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        error: {
          code: "NOT_FOUND",
          message: "Route not found.",
        },
      });
    },
  );

  it("does not hard-delete immutable Prisma models in API modules", async () => {
    const moduleFiles = await listTypeScriptFiles(
      path.join(process.cwd(), "src", "modules"),
    );
    const deleteCallPattern = new RegExp(
      `\\b(?:prisma|tx)\\.(?:${immutableDelegateNames.join("|")})\\.delete(?:Many)?\\s*\\(`,
    );
    const offenders: string[] = [];

    for (const filePath of moduleFiles) {
      const source = await readFile(filePath, "utf8");

      if (deleteCallPattern.test(source)) {
        offenders.push(path.relative(process.cwd(), filePath));
      }
    }

    expect(offenders).toEqual([]);
  });
});

async function listTypeScriptFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        return listTypeScriptFiles(entryPath);
      }

      return entry.isFile() && entry.name.endsWith(".ts") ? [entryPath] : [];
    }),
  );

  return files.flat();
}
