import { createHmac } from "node:crypto";

import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  orderFindFirst: vi.fn(),
  customerFeedbackFindUnique: vi.fn(),
  customerFeedbackCreate: vi.fn(),
  transaction: vi.fn(async (callback: (tx: unknown) => unknown) =>
    callback(mockPrisma),
  ),
}));

const mockPrisma = vi.hoisted(() => ({
  order: {
    findFirst: dbMocks.orderFindFirst,
  },
  customerFeedback: {
    findUnique: dbMocks.customerFeedbackFindUnique,
    create: dbMocks.customerFeedbackCreate,
  },
  $transaction: dbMocks.transaction,
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@repo/db", () => ({
  runWithPrismaContext: (_context: unknown, callback: () => unknown) =>
    callback(),
  runWithPrismaUser: (
    _userId: string | null | undefined,
    callback: () => unknown,
  ) => callback(),
  prisma: mockPrisma,
  Prisma: {
    DbNull: Symbol("DbNull"),
  },
}));

const orderId = "99999999-9999-4999-8999-999999999999";
const publicId = "ord_public_123";
const userId = "11111111-1111-4111-8111-111111111111";
const outletId = "33333333-3333-4333-8333-333333333333";
const brandId = "66666666-6666-4666-8666-666666666666";
const otherBrandId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const orderItemId = "77777777-7777-4777-8777-777777777777";
const otherOrderItemId = "88888888-8888-4888-8888-888888888888";
const menuItemId = "55555555-5555-4555-8555-555555555555";
const feedbackId = "12121212-1212-4121-8121-121212121212";

function signedInAuthorization(overrides: Record<string, unknown> = {}) {
  return {
    user: { id: userId, name: "Signed In User", email: "user@example.com" },
    memberships: [],
    accessibleOutlets: [],
    hasAdminAccess: false,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
    ...overrides,
  };
}

function ownedOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: orderId,
    publicId,
    userId,
    isGuest: false,
    status: "delivered",
    outletId,
    items: [
      { id: orderItemId, brandId, menuItemId },
      { id: otherOrderItemId, brandId: otherBrandId, menuItemId: null },
    ],
    customerFeedback: [],
    ...overrides,
  };
}

function guestOrder(overrides: Record<string, unknown> = {}) {
  return ownedOrder({ userId: null, isGuest: true, ...overrides });
}

function createdFeedbackRow(overrides: Record<string, unknown> = {}) {
  return {
    id: feedbackId,
    brandId,
    rating: 5,
    reviewText: "Loved it",
    status: "pending",
    createdAt: new Date("2026-06-21T12:00:00.000Z"),
    items: [
      {
        id: "feedback-item-1",
        orderItemId,
        menuItemId,
        rating: 4,
        reviewText: null,
      },
    ],
    ...overrides,
  };
}

// Mints a guest tracking cookie matching orders.service signGuestTrackingToken.
function guestTrackingCookie(targetPublicId: string): string {
  const secret =
    process.env.BETTER_AUTH_SECRET ?? process.env.JWT_ACCESS_SECRET ?? "";
  const expiresAt = Date.now() + 60_000;
  const payload = `${targetPublicId}.${expiresAt}`;
  const signature = createHmac("sha256", secret).update(payload).digest(
    "base64url",
  );
  const value = `${payload}.${signature}`;
  return `dk_order_tracking_${targetPublicId}=${encodeURIComponent(value)}`;
}

function submitBody(overrides: Record<string, unknown> = {}) {
  return {
    brandId,
    rating: 5,
    reviewText: "Loved it",
    items: [{ orderItemId, rating: 4 }],
    ...overrides,
  };
}

describe("customer feedback submission route", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);
    Object.values(dbMocks).forEach((mock) => mock.mockReset());
    dbMocks.transaction.mockImplementation(async (callback) =>
      callback(mockPrisma),
    );
    dbMocks.customerFeedbackFindUnique.mockResolvedValue(null);
    dbMocks.customerFeedbackCreate.mockResolvedValue(createdFeedbackRow());
  });

  it("creates feedback for an order owned by the signed-in user", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue(ownedOrder());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/feedback/${publicId}`)
      .set("x-dk-market", "IN")
      .send(submitBody());

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual({
      id: feedbackId,
      brandId,
      rating: 5,
      reviewText: "Loved it",
      status: "pending",
      createdAt: "2026-06-21T12:00:00.000Z",
      replies: [],
      items: [
        {
          id: "feedback-item-1",
          orderItemId,
          menuItemId,
          rating: 4,
          reviewText: null,
        },
      ],
    });
    expect(dbMocks.customerFeedbackCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          orderId,
          userId,
          outletId,
          brandId,
          rating: 5,
          reviewText: "Loved it",
          status: "pending",
          items: {
            create: [
              { orderItemId, menuItemId, rating: 4, reviewText: null },
            ],
          },
        }),
      }),
    );
  });

  it("allows a guest with a valid tracking cookie to submit feedback", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(guestOrder());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/feedback/${publicId}`)
      .set("x-dk-market", "IN")
      .set("Cookie", guestTrackingCookie(publicId))
      .send(submitBody());

    expect(response.status).toBe(201);
    expect(dbMocks.customerFeedbackCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: null }),
      }),
    );
  });

  it("rejects a non-owner signed-in user with 403", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization({
        user: {
          id: "deadbeef-dead-4ead-8ead-deaddeaddead",
          name: "Someone Else",
          email: "other@example.com",
        },
      }),
    );
    dbMocks.orderFindFirst.mockResolvedValue(ownedOrder());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/feedback/${publicId}`)
      .set("x-dk-market", "IN")
      .send(submitBody());

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
    expect(dbMocks.customerFeedbackCreate).not.toHaveBeenCalled();
  });

  it("rejects an anonymous guest without a tracking cookie with 403", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(guestOrder());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/feedback/${publicId}`)
      .set("x-dk-market", "IN")
      .send(submitBody());

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
    expect(dbMocks.customerFeedbackCreate).not.toHaveBeenCalled();
  });

  it("rejects feedback on an order that is not yet fulfilled", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue(ownedOrder({ status: "preparing" }));

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/feedback/${publicId}`)
      .set("x-dk-market", "IN")
      .send(submitBody());

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
    expect(dbMocks.customerFeedbackCreate).not.toHaveBeenCalled();
  });

  it("rejects a rating outside the 1-5 range", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue(ownedOrder());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/feedback/${publicId}`)
      .set("x-dk-market", "IN")
      .send(submitBody({ rating: 6 }));

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(dbMocks.orderFindFirst).not.toHaveBeenCalled();
  });

  it("rejects a brand that is not part of the order", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue(ownedOrder());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/feedback/${publicId}`)
      .set("x-dk-market", "IN")
      .send(submitBody({ brandId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" }));

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(dbMocks.customerFeedbackCreate).not.toHaveBeenCalled();
  });

  it("rejects an orderItemId that belongs to a different brand", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue(ownedOrder());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/feedback/${publicId}`)
      .set("x-dk-market", "IN")
      .send(submitBody({ items: [{ orderItemId: otherOrderItemId, rating: 3 }] }));

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(dbMocks.customerFeedbackCreate).not.toHaveBeenCalled();
  });

  it("returns 409 when the brand has already been reviewed", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue(ownedOrder());
    dbMocks.customerFeedbackFindUnique.mockResolvedValue({ id: feedbackId });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/feedback/${publicId}`)
      .set("x-dk-market", "IN")
      .send(submitBody());

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
    expect(dbMocks.customerFeedbackCreate).not.toHaveBeenCalled();
  });

  it("returns 404 when the order does not exist", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/feedback/${publicId}`)
      .set("x-dk-market", "IN")
      .send(submitBody());

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
});

describe("customer feedback eligibility route", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);
    Object.values(dbMocks).forEach((mock) => mock.mockReset());
  });

  it("reports per-brand eligibility for a fulfilled owned order", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue({
      id: orderId,
      publicId,
      userId,
      isGuest: false,
      status: "delivered",
      items: [
        { brandId, brandName: "Daddy's Kitchen" },
        { brandId: otherBrandId, brandName: "Other Brand" },
      ],
      customerFeedback: [
        {
          id: feedbackId,
          brandId: otherBrandId,
          rating: 4,
          reviewText: "Good",
          status: "responded",
          createdAt: new Date("2026-06-21T12:00:00.000Z"),
          items: [
            {
              id: "feedback-item-1",
              orderItemId,
              menuItemId,
              rating: 4,
              reviewText: null,
            },
          ],
          replies: [
            {
              id: "reply-1",
              message: "Thank you!",
              createdAt: new Date("2026-06-21T12:05:00.000Z"),
              user: { name: "Staff" },
            },
          ],
        },
      ],
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/feedback/eligibility/${publicId}`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      publicId,
      status: "delivered",
      fulfilled: true,
      brands: [
        {
          brandId,
          brandName: "Daddy's Kitchen",
          alreadySubmitted: false,
          eligible: true,
          feedback: null,
        },
        {
          brandId: otherBrandId,
          brandName: "Other Brand",
          alreadySubmitted: true,
          eligible: false,
          feedback: {
            id: feedbackId,
            brandId: otherBrandId,
            rating: 4,
            reviewText: "Good",
            status: "responded",
            createdAt: "2026-06-21T12:00:00.000Z",
            items: [
              {
                id: "feedback-item-1",
                orderItemId,
                menuItemId,
                rating: 4,
                reviewText: null,
              },
            ],
            replies: [
              {
                id: "reply-1",
                message: "Thank you!",
                authorName: "Staff",
                createdAt: "2026-06-21T12:05:00.000Z",
              },
            ],
          },
        },
      ],
    });
  });

  it("marks brands ineligible when the order is not yet fulfilled", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue({
      id: orderId,
      publicId,
      userId,
      isGuest: false,
      status: "preparing",
      items: [{ brandId, brandName: "Daddy's Kitchen" }],
      customerFeedback: [],
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/feedback/eligibility/${publicId}`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data.fulfilled).toBe(false);
    expect(response.body.data.brands[0].eligible).toBe(false);
  });

  it("rejects eligibility lookups for non-owners with 403", async () => {
    dbMocks.orderFindFirst.mockResolvedValue({
      id: orderId,
      publicId,
      userId,
      isGuest: false,
      status: "delivered",
      items: [{ brandId, brandName: "Daddy's Kitchen" }],
      customerFeedback: [],
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/feedback/eligibility/${publicId}`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });
});
