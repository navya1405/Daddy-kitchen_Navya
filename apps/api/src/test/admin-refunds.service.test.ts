import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  refundCount: vi.fn(),
  refundFindMany: vi.fn(),
  refundFindFirst: vi.fn(),
  refundUpdate: vi.fn(),
  auditLogFindMany: vi.fn(),
  auditLogCreate: vi.fn(),
  transaction: vi.fn(),
}));

const mockPrisma = vi.hoisted(() => ({
  refund: {
    count: dbMocks.refundCount,
    findMany: dbMocks.refundFindMany,
    findFirst: dbMocks.refundFindFirst,
    update: dbMocks.refundUpdate,
  },
  auditLog: {
    findMany: dbMocks.auditLogFindMany,
    create: dbMocks.auditLogCreate,
  },
  $transaction: dbMocks.transaction,
}));

vi.mock("@repo/db", () => ({
  prisma: mockPrisma,
  Prisma: { QueryMode: { insensitive: "insensitive" } },
}));

function authorization() {
  return {
    user: { id: "user-1" },
    accessibleOutlets: [{ id: "outlet-1", code: "LON", name: "London" }],
  };
}

function refundRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    paymentId: "10000000-0000-0000-0000-000000000001",
    orderId: "20000000-0000-0000-0000-000000000001",
    createdByUserId: "user-1",
    status: "failed",
    amountMinor: 1500,
    reason: "Cancelled",
    gatewayReference: "re_123",
    failureCode: "StripeError",
    failureMessage: "Stripe failed",
    attemptCount: 5,
    lastAttemptAt: new Date("2026-06-25T10:00:00.000Z"),
    nextAttemptAt: null,
    idempotencyKey: "refund:00000000-0000-0000-0000-000000000001",
    processedAt: null,
    createdAt: new Date("2026-06-25T09:00:00.000Z"),
    payment: {
      id: "10000000-0000-0000-0000-000000000001",
      type: "full",
      gateway: "stripe",
      currencyCode: "GBP",
      gatewayReference: "pi_123",
      externalReference: null,
    },
    order: {
      id: "20000000-0000-0000-0000-000000000001",
      publicId: "DK-ABC123",
      currencyCode: "GBP",
      customerName: "Ada Lovelace",
      customerEmail: "ada@example.com",
      outlet: { id: "outlet-1", code: "LON", name: "London" },
    },
    ...overrides,
  };
}

describe("admin refunds service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMocks.transaction.mockImplementation(async (callback) =>
      callback({
        refund: mockPrisma.refund,
        auditLog: mockPrisma.auditLog,
      }),
    );
  });

  it("lists refunds scoped to the admin outlet and market", async () => {
    const { listAdminRefunds } = await import(
      "@/modules/admin/refunds/refunds.service.js"
    );
    dbMocks.refundCount.mockResolvedValue(1);
    dbMocks.refundFindMany.mockResolvedValue([refundRow()]);

    const result = await listAdminRefunds({
      authorization: authorization() as never,
      market: "UK",
      query: { status: "failed", search: "ABC", page: 1, pageSize: 20 },
    });

    expect(dbMocks.refundFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: "failed",
          order: { market: "UK", outletId: "outlet-1" },
        }),
      }),
    );
    expect(result.refunds).toEqual([
      expect.objectContaining({
        id: "00000000-0000-0000-0000-000000000001",
        orderDisplayReference: "#ABC123",
        customerName: "Ada Lovelace",
        status: "failed",
      }),
    ]);
  });

  it("returns refund detail with gateway fields and audit events", async () => {
    const { getAdminRefundDetail } = await import(
      "@/modules/admin/refunds/refunds.service.js"
    );
    dbMocks.refundFindFirst.mockResolvedValue(refundRow());
    dbMocks.auditLogFindMany.mockResolvedValue([
      {
        id: "30000000-0000-0000-0000-000000000001",
        action: "RETRY_REFUND",
        actorUserId: "user-1",
        requestId: "req-1",
        createdAt: new Date("2026-06-25T11:00:00.000Z"),
      },
    ]);

    const result = await getAdminRefundDetail({
      authorization: authorization() as never,
      market: "UK",
      refundId: "00000000-0000-0000-0000-000000000001",
    });

    expect(result).toEqual(
      expect.objectContaining({
        paymentGatewayReference: "pi_123",
        failureCode: "StripeError",
        attemptCount: 5,
        retryable: true,
        auditEvents: [expect.objectContaining({ action: "RETRY_REFUND" })],
      }),
    );
  });

  it("queues a failed refund for retry and writes audit", async () => {
    const { retryAdminRefund } = await import(
      "@/modules/admin/refunds/refunds.service.js"
    );
    dbMocks.refundFindFirst
      .mockResolvedValueOnce({ id: "00000000-0000-0000-0000-000000000001", status: "failed" })
      .mockResolvedValueOnce(refundRow({ status: "pending", failureCode: null, failureMessage: null }));
    dbMocks.auditLogFindMany.mockResolvedValue([]);

    const result = await retryAdminRefund({
      authorization: authorization() as never,
      market: "UK",
      refundId: "00000000-0000-0000-0000-000000000001",
      requestId: "req-1",
    });

    expect(dbMocks.refundUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "00000000-0000-0000-0000-000000000001" },
        data: expect.objectContaining({
          status: "pending",
          failureCode: null,
          failureMessage: null,
          attemptCount: 0,
          lastAttemptAt: null,
          nextAttemptAt: null,
          lockedAt: null,
          lockToken: null,
        }),
      }),
    );
    expect(dbMocks.auditLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "RETRY_REFUND",
          entityType: "Refund",
          requestId: "req-1",
        }),
      }),
    );
    expect(result.status).toBe("pending");
  });
});
