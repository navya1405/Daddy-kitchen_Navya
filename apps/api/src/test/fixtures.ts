import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";

export function createAuthorizationContext(
  overrides: Partial<AuthorizationContext> = {},
): AuthorizationContext {
  return {
    user: {
      id: "11111111-1111-1111-1111-111111111111",
      name: "Test User",
      email: "test.user@example.com",
    },
    memberships: [
      {
        id: "22222222-2222-2222-2222-222222222222",
        role: "super_admin",
        outletId: null,
        outletCode: null,
        outletName: null,
        outletCity: null,
      },
    ],
    accessibleOutlets: [
      {
        id: "33333333-3333-3333-3333-333333333333",
        code: "LDN-01",
        name: "London Outlet",
        city: "London",
      },
    ],
    hasAdminAccess: true,
    hasSuperAdminAccess: true,
    isGlobalSuperAdmin: true,
    ...overrides,
  };
}
