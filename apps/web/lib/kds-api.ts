import type { AppRuntimeConfig } from "@repo/config";
import type { ApiError, ApiSuccess, OrderStatus } from "@repo/shared";

type KdsRuntimeConfig = Pick<
  AppRuntimeConfig,
  "publicApiUrl" | "apiBasePath" | "market"
>;

export type KdsBranch = {
  id: string;
  code: string;
  name: string;
  city?: string;
  address?: string;
};

export type KdsSession = {
  accessToken: string;
  tokenType: string;
  branch: {
    id: string;
    code: string;
    name: string;
  };
};

export type KdsQueueItem = {
  id: string;
  menuItemId: string;
  menuItemName: string;
  quantity: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
};

export type KdsQueueKitchen = {
  id: string;
  name: string;
  status: OrderStatus;
  itemCount: number;
  items: KdsQueueItem[];
};

export type KdsQueueOrder = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  guestName: string;
  createdAt: string;
  updatedAt: string;
  itemCount: number;
  kitchens: KdsQueueKitchen[];
};

export type KdsQueue = {
  branch: {
    id: string;
    code: string;
    name: string;
  } | null;
  generatedAt: string;
  orders: KdsQueueOrder[];
};

function getApiUrl(runtime: KdsRuntimeConfig, path: string) {
  return `${runtime.publicApiUrl}${runtime.apiBasePath}${path}`;
}

async function request<T>(
  runtime: KdsRuntimeConfig,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(getApiUrl(runtime, path), init);
  const json = (await response.json()) as ApiSuccess<T> | ApiError;

  if (!response.ok) {
    const error = "error" in json ? json.error : null;
    throw new Error(error?.message ?? "Request failed.");
  }

  return (json as ApiSuccess<T>).data;
}

export async function getKdsBranches(
  runtime: KdsRuntimeConfig,
): Promise<KdsBranch[]> {
  const payload = await request<{ branches: KdsBranch[] }>(
    runtime,
    "/public/branches",
    {
      headers: {
        "x-dk-market": runtime.market.market,
      },
    },
  );

  return payload.branches;
}

export async function createKdsSession(
  runtime: KdsRuntimeConfig,
  input: { branchCode: string; pin: string },
) {
  return request<KdsSession>(runtime, "/kds/session", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-dk-market": runtime.market.market,
    },
    body: JSON.stringify(input),
  });
}

export async function getKdsQueue(runtime: KdsRuntimeConfig, token: string) {
  return request<KdsQueue>(runtime, "/kds/orders", {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      "x-dk-market": runtime.market.market,
    },
  });
}

export async function updateKdsOrderItemStatus(
  runtime: KdsRuntimeConfig,
  token: string,
  orderItemId: string,
  input: {
    status: Extract<OrderStatus, "preparing" | "ready" | "completed">;
    note?: string;
  },
) {
  return request<{
    orderItem: {
      id: string;
      orderId: string;
      status: OrderStatus;
      updatedAt: string;
    };
    order: {
      id: string;
      orderNumber: string;
      status: OrderStatus;
      updatedAt: string;
    };
  }>(runtime, `/kds/order-items/${orderItemId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "x-dk-market": runtime.market.market,
    },
    body: JSON.stringify(input),
  });
}
