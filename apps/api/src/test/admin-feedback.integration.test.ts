import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const feedbackServiceMocks = vi.hoisted(() => ({
  listAdminFeedback: vi.fn(),
  replyToAdminFeedback: vi.fn(),
  setAdminFeedbackHidden: vi.fn(),
  getAdminFeedbackItemDetail: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/admin/feedback/feedback.service.js", () => ({
  listAdminFeedback: feedbackServiceMocks.listAdminFeedback,
  replyToAdminFeedback: feedbackServiceMocks.replyToAdminFeedback,
  setAdminFeedbackHidden: feedbackServiceMocks.setAdminFeedbackHidden,
  getAdminFeedbackItemDetail: feedbackServiceMocks.getAdminFeedbackItemDetail,
}));

const FEEDBACK_ID = "11111111-1111-4111-8111-111111111111";
const MENU_ITEM_ID = "22222222-2222-4222-8222-222222222222";

describe("admin feedback routes", () => {
  const authorization = createAuthorizationContext({
    hasAdminAccess: true,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  });

  const listResult = {
    page: 1,
    pageSize: 20,
    total: 1,
    totalPages: 1,
    counts: { all: 1, pending: 1, responded: 0, hidden: 0 },
    feedback: [
      {
        id: FEEDBACK_ID,
        orderId: "33333333-3333-4333-8333-333333333333",
        orderPublicId: "ckpublicid000001",
        orderReference: "#000001",
        brandId: "44444444-4444-4444-4444-444444444444",
        brandName: "Grill",
        customerName: "Ada Lovelace",
        rating: 4,
        reviewText: "Tasty!",
        status: "pending",
        replies: [],
        createdAt: "2026-06-21T10:00:00.000Z",
      },
    ],
  };

  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    Object.values(feedbackServiceMocks).forEach((mock) => mock.mockReset());
    authorizationMocks.readAuthorizationContext.mockResolvedValue(authorization);
  });

  it("lists feedback with parsed query defaults", async () => {
    feedbackServiceMocks.listAdminFeedback.mockResolvedValue(listResult);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/feedback")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: listResult });
    expect(feedbackServiceMocks.listAdminFeedback).toHaveBeenCalledWith(
      authorization,
      "UK",
      { status: "all", page: 1, pageSize: 20 },
    );
  });

  it("forwards status, search, and pagination filters", async () => {
    feedbackServiceMocks.listAdminFeedback.mockResolvedValue(listResult);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/feedback?status=pending&search=tasty&page=2&pageSize=5")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(feedbackServiceMocks.listAdminFeedback).toHaveBeenCalledWith(
      authorization,
      "UK",
      { status: "pending", search: "tasty", page: 2, pageSize: 5 },
    );
  });

  it("rejects an unknown status filter", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/feedback?status=banana")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(422);
    expect(feedbackServiceMocks.listAdminFeedback).not.toHaveBeenCalled();
  });

  it("replies to a review", async () => {
    feedbackServiceMocks.replyToAdminFeedback.mockResolvedValue({
      id: FEEDBACK_ID,
      status: "responded",
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/admin/feedback/${FEEDBACK_ID}/reply`)
      .set("x-dk-market", "UK")
      .send({ message: "Thanks for the kind words!" });

    expect(response.status).toBe(201);
    expect(feedbackServiceMocks.replyToAdminFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        market: "UK",
        feedbackId: FEEDBACK_ID,
        body: { message: "Thanks for the kind words!" },
      }),
    );
  });

  it("rejects an empty reply", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/admin/feedback/${FEEDBACK_ID}/reply`)
      .set("x-dk-market", "UK")
      .send({ message: "" });

    expect(response.status).toBe(422);
    expect(feedbackServiceMocks.replyToAdminFeedback).not.toHaveBeenCalled();
  });

  it("hides a review", async () => {
    feedbackServiceMocks.setAdminFeedbackHidden.mockResolvedValue({
      id: FEEDBACK_ID,
      status: "hidden",
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/admin/feedback/${FEEDBACK_ID}/hide`)
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(feedbackServiceMocks.setAdminFeedbackHidden).toHaveBeenCalledWith(
      expect.objectContaining({
        market: "UK",
        feedbackId: FEEDBACK_ID,
        hidden: true,
      }),
    );
  });

  it("unhides a review", async () => {
    feedbackServiceMocks.setAdminFeedbackHidden.mockResolvedValue({
      id: FEEDBACK_ID,
      status: "pending",
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/admin/feedback/${FEEDBACK_ID}/unhide`)
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(feedbackServiceMocks.setAdminFeedbackHidden).toHaveBeenCalledWith(
      expect.objectContaining({
        market: "UK",
        feedbackId: FEEDBACK_ID,
        hidden: false,
      }),
    );
  });

  it("returns item feedback detail", async () => {
    const detail = {
      menuItemId: MENU_ITEM_ID,
      menuItemName: "Smash Burger",
      brandName: "Grill",
      averageRating: 4.2,
      reviewCount: 5,
      histogram: { "5": 2, "4": 2, "3": 1, "2": 0, "1": 0 },
      reviews: [],
    };
    feedbackServiceMocks.getAdminFeedbackItemDetail.mockResolvedValue(detail);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/admin/feedback/items/${MENU_ITEM_ID}`)
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: detail });
    expect(
      feedbackServiceMocks.getAdminFeedbackItemDetail,
    ).toHaveBeenCalledWith(authorization, "UK", MENU_ITEM_ID);
  });

  it("rejects a non-uuid menu item id", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/feedback/items/not-a-uuid")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(422);
    expect(
      feedbackServiceMocks.getAdminFeedbackItemDetail,
    ).not.toHaveBeenCalled();
  });

  it("returns 401 for unauthenticated requests", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get("/api/v1/admin/feedback");

    expect(response.status).toBe(401);
    expect(feedbackServiceMocks.listAdminFeedback).not.toHaveBeenCalled();
  });

  it("returns 403 when the signed-in user lacks admin access", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext({
        hasAdminAccess: false,
        hasSuperAdminAccess: false,
        isGlobalSuperAdmin: false,
        memberships: [],
        accessibleOutlets: [],
      }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get("/api/v1/admin/feedback");

    expect(response.status).toBe(403);
    expect(feedbackServiceMocks.listAdminFeedback).not.toHaveBeenCalled();
  });
});
