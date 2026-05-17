import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const staffServiceMocks = vi.hoisted(() => ({
  createAdminStaffRoleAssignment: vi.fn(),
  deactivateAdminStaffRoleAssignment: vi.fn(),
  listAdminStaffRoleAssignments: vi.fn(),
  listAdminStaffUsers: vi.fn(),
  updateAdminStaffRoleAssignment: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/admin/staff/staff.service.js", () => ({
  createAdminStaffRoleAssignment:
    staffServiceMocks.createAdminStaffRoleAssignment,
  deactivateAdminStaffRoleAssignment:
    staffServiceMocks.deactivateAdminStaffRoleAssignment,
  listAdminStaffRoleAssignments:
    staffServiceMocks.listAdminStaffRoleAssignments,
  listAdminStaffUsers: staffServiceMocks.listAdminStaffUsers,
  updateAdminStaffRoleAssignment:
    staffServiceMocks.updateAdminStaffRoleAssignment,
}));

describe("admin staff routes", () => {
  const authorization = createAuthorizationContext({
    hasAdminAccess: true,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  });

  const assignment = {
    id: "77777777-7777-4777-8777-777777777777",
    userId: "88888888-8888-4888-8888-888888888888",
    userName: "Kitchen Staff",
    userEmail: "kitchen@example.com",
    outletId: "33333333-3333-4333-8333-333333333333",
    outletCode: "LDN-01",
    outletName: "London Outlet",
    role: "kitchen_staff",
    isActive: true,
    createdAt: "2026-05-17T10:00:00.000Z",
    updatedAt: "2026-05-17T10:00:00.000Z",
  };

  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    staffServiceMocks.createAdminStaffRoleAssignment.mockReset();
    staffServiceMocks.deactivateAdminStaffRoleAssignment.mockReset();
    staffServiceMocks.listAdminStaffRoleAssignments.mockReset();
    staffServiceMocks.listAdminStaffUsers.mockReset();
    staffServiceMocks.updateAdminStaffRoleAssignment.mockReset();

    authorizationMocks.readAuthorizationContext.mockResolvedValue(authorization);
  });

  it("lists users available for staff role assignment", async () => {
    const users = [
      {
        id: assignment.userId,
        name: assignment.userName,
        email: assignment.userEmail,
        memberships: [],
      },
    ];
    staffServiceMocks.listAdminStaffUsers.mockResolvedValue(users);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/staff/users")
      .query({ search: "kitchen" })
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: users });
    expect(staffServiceMocks.listAdminStaffUsers).toHaveBeenCalledWith({
      authorization,
      search: "kitchen",
    });
  });

  it("lists staff role assignments", async () => {
    staffServiceMocks.listAdminStaffRoleAssignments.mockResolvedValue([
      assignment,
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/staff/role-assignments")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [assignment] });
    expect(staffServiceMocks.listAdminStaffRoleAssignments).toHaveBeenCalledWith(
      {
        authorization,
        market: "UK",
      },
    );
  });

  it("assigns a staff role", async () => {
    staffServiceMocks.createAdminStaffRoleAssignment.mockResolvedValue(
      assignment,
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/staff/role-assignments")
      .set("x-dk-market", "UK")
      .send({
        userId: assignment.userId,
        outletId: assignment.outletId,
        role: "kitchen_staff",
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: assignment });
    expect(staffServiceMocks.createAdminStaffRoleAssignment).toHaveBeenCalledWith(
      {
        authorization,
        market: "UK",
        body: {
          userId: assignment.userId,
          outletId: assignment.outletId,
          role: "kitchen_staff",
        },
      },
    );
  });

  it("rejects non-staff roles", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/staff/role-assignments")
      .send({
        userId: assignment.userId,
        role: "outlet_admin",
      });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(staffServiceMocks.createAdminStaffRoleAssignment).not.toHaveBeenCalled();
  });

  it("updates a staff role assignment", async () => {
    staffServiceMocks.updateAdminStaffRoleAssignment.mockResolvedValue({
      ...assignment,
      role: "counter_staff",
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch(`/api/v1/admin/staff/role-assignments/${assignment.id}`)
      .send({ role: "counter_staff" });

    expect(response.status).toBe(200);
    expect(response.body.data.role).toBe("counter_staff");
    expect(staffServiceMocks.updateAdminStaffRoleAssignment).toHaveBeenCalledWith(
      {
        authorization,
        market: "UK",
        assignmentId: assignment.id,
        body: { role: "counter_staff" },
      },
    );
  });

  it("deactivates a staff role assignment", async () => {
    staffServiceMocks.deactivateAdminStaffRoleAssignment.mockResolvedValue({
      success: true,
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).delete(
      `/api/v1/admin/staff/role-assignments/${assignment.id}`,
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { success: true } });
    expect(
      staffServiceMocks.deactivateAdminStaffRoleAssignment,
    ).toHaveBeenCalledWith({
      authorization,
      market: "UK",
      assignmentId: assignment.id,
    });
  });
});
