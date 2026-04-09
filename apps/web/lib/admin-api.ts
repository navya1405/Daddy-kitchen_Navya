import type { ApiError, ApiSuccess, AuthUser, OrderStatus } from "@repo/shared";

export type AdminRuntimeConfig = {
  publicApiUrl: string;
  apiBasePath: string;
  market: string;
  currency: string;
  taxMode: string;
  paymentProvider: string;
};

export type AdminBranch = {
  id: string;
  code: string;
  name: string;
  city: string;
  isActive: boolean;
};

export type AdminKitchen = {
  id: string;
  branchId: string;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  categories: AdminCategory[];
};

export type AdminCategory = {
  id: string;
  branchId: string;
  kitchenId: string;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  menuItems: AdminMenuItem[];
};

export type AdminMenuItem = {
  id: string;
  branchId: string;
  kitchenId: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string | null;
  priceMinor: number;
  currency: string;
  isAvailable: boolean;
  sortOrder: number;
};

export type AdminOrderListItem = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  guestName: string;
  currency: string;
  totalMinor: number;
  createdAt: string;
  items: Array<{
    id: string;
    kitchenId: string;
    menuItemName: string;
    quantity: number;
    status: OrderStatus;
  }>;
};

export type AdminOrderDetail = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  guestName: string;
  guestPhone: string;
  guestEmail: string | null;
  currency: string;
  taxLabel: string;
  paymentProvider: string;
  subtotalMinor: number;
  taxMinor: number;
  totalMinor: number;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: string;
    kitchenId: string;
    menuItemId: string;
    menuItemName: string;
    quantity: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
    status: OrderStatus;
    kitchen: {
      id: string;
      name: string;
    };
  }>;
  statusHistory: Array<{
    id: string;
    status: OrderStatus;
    note: string | null;
    createdAt: string;
    changedByUser: {
      id: string;
      email: string;
      displayName: string;
    } | null;
  }>;
};

export type AdminOverview = {
  branch: {
    id: string;
    code: string;
    name: string;
    city: string;
    address: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
  };
  kitchens: AdminKitchen[];
  metrics: {
    kitchensCount: number;
    activeKitchensCount: number;
    categoriesCount: number;
    menuItemsCount: number;
    availableItemsCount: number;
    activeOrdersCount: number;
  };
  recentOrders: AdminOrderListItem[];
};

export type AdminSession = {
  accessToken: string;
  tokenType: string;
  user: AuthUser;
};

async function request<T>(
  runtime: AdminRuntimeConfig,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(
    `${runtime.publicApiUrl}${runtime.apiBasePath}${path}`,
    init,
  );
  const json = (await response.json()) as ApiSuccess<T> | ApiError;

  if (!response.ok) {
    const error = "error" in json ? json.error : null;
    throw new Error(error?.message ?? "Request failed.");
  }

  return (json as ApiSuccess<T>).data;
}

function withJson(token?: string, body?: unknown): RequestInit {
  return {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  };
}

export async function loginAdmin(
  runtime: AdminRuntimeConfig,
  input: { email: string; password: string },
) {
  return request<AdminSession>(runtime, "/admin/auth/login", withJson(undefined, input));
}

export async function getAdminMe(runtime: AdminRuntimeConfig, token: string) {
  return request<{ user: AuthUser }>(runtime, "/admin/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function getAdminBranches(
  runtime: AdminRuntimeConfig,
  token: string,
) {
  return request<{ branches: AdminBranch[] }>(runtime, "/admin/branches", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function getAdminOverview(
  runtime: AdminRuntimeConfig,
  token: string,
  branchCode: string,
) {
  return request<AdminOverview>(runtime, `/admin/branches/${branchCode}/overview`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function getAdminOrderDetail(
  runtime: AdminRuntimeConfig,
  token: string,
  branchCode: string,
  orderId: string,
) {
  return request<{ branch: AdminOverview["branch"]; order: AdminOrderDetail }>(
    runtime,
    `/admin/branches/${branchCode}/orders/${orderId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );
}

export async function updateKitchenActive(
  runtime: AdminRuntimeConfig,
  token: string,
  branchCode: string,
  kitchenId: string,
  isActive: boolean,
) {
  return request<{ kitchen: Pick<AdminKitchen, "id" | "name" | "slug" | "isActive"> }>(
    runtime,
    `/admin/branches/${branchCode}/kitchens/${kitchenId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isActive }),
    },
  );
}

export async function createCategory(
  runtime: AdminRuntimeConfig,
  token: string,
  branchCode: string,
  input: {
    kitchenId: string;
    name: string;
    slug: string;
    sortOrder: number;
    isActive: boolean;
  },
) {
  return request<{ category: AdminCategory }>(
    runtime,
    `/admin/branches/${branchCode}/categories`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    },
  );
}

export async function updateCategory(
  runtime: AdminRuntimeConfig,
  token: string,
  categoryId: string,
  input: Partial<{
    name: string;
    slug: string;
    sortOrder: number;
    isActive: boolean;
  }>,
) {
  return request<{ category: AdminCategory }>(runtime, `/admin/categories/${categoryId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
}

export async function deleteCategory(
  runtime: AdminRuntimeConfig,
  token: string,
  categoryId: string,
) {
  return request<{ deleted: true; categoryId: string }>(
    runtime,
    `/admin/categories/${categoryId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );
}

export async function createMenuItem(
  runtime: AdminRuntimeConfig,
  token: string,
  branchCode: string,
  input: {
    kitchenId: string;
    categoryId: string;
    name: string;
    slug: string;
    description?: string;
    priceMinor: number;
    sortOrder: number;
    isAvailable: boolean;
  },
) {
  return request<{ menuItem: AdminMenuItem }>(
    runtime,
    `/admin/branches/${branchCode}/menu-items`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    },
  );
}

export async function updateMenuItem(
  runtime: AdminRuntimeConfig,
  token: string,
  menuItemId: string,
  input: Partial<{
    categoryId: string;
    name: string;
    slug: string;
    description: string;
    priceMinor: number;
    sortOrder: number;
    isAvailable: boolean;
  }>,
) {
  return request<{ menuItem: AdminMenuItem }>(runtime, `/admin/menu-items/${menuItemId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
}

export async function updateMenuItemAvailability(
  runtime: AdminRuntimeConfig,
  token: string,
  menuItemId: string,
  isAvailable: boolean,
) {
  return request<{ menuItem: Pick<AdminMenuItem, "id" | "isAvailable"> }>(
    runtime,
    `/admin/menu-items/${menuItemId}/availability`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isAvailable }),
    },
  );
}

export async function deleteMenuItem(
  runtime: AdminRuntimeConfig,
  token: string,
  menuItemId: string,
) {
  return request<{ deleted: true; menuItemId: string }>(
    runtime,
    `/admin/menu-items/${menuItemId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );
}

export async function updateBranchPin(
  runtime: AdminRuntimeConfig,
  token: string,
  branchCode: string,
  pin: string,
) {
  return request<{ branch: { id: string; code: string; updatedAt: string } }>(
    runtime,
    `/admin/branches/${branchCode}/kds-pin`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ pin }),
    },
  );
}
