import type { AppRuntimeConfig } from "@repo/config";

type ApiSuccess<T> = {
  data: T;
};

type Branch = {
  id: string;
  code: string;
  name: string;
  city: string;
  address: string;
};

type MarketSnapshot = {
  currency: string;
  taxMode: "VAT" | "GST";
  paymentProvider: "stripe" | "razorpay";
};

type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  priceMinor: number;
  currency: string;
};

type MenuCategory = {
  id: string;
  name: string;
  slug: string;
  menuItems: MenuItem[];
};

type Kitchen = {
  id: string;
  name: string;
  slug: string;
  categories: MenuCategory[];
};

type BranchMenu = {
  branch: {
    id: string;
    code: string;
    name: string;
    city: string;
  };
  kitchens: Kitchen[];
  market: MarketSnapshot;
};

type OrderDetails = {
  order: {
    id: string;
    orderNumber: string;
    status: "placed" | "preparing" | "ready" | "completed";
    guestName: string;
    currency: string;
    taxLabel: "VAT" | "GST";
    paymentProvider: "stripe" | "razorpay";
    subtotalMinor: number;
    taxMinor: number;
    totalMinor: number;
    createdAt: string;
  };
  branch: {
    id: string;
    code: string;
    name: string;
    city: string;
  };
  kitchensInvolved: Array<{ id: string; name: string }>;
  items: Array<{
    id: string;
    menuItemName: string;
    quantity: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
    kitchen: {
      id: string;
      name: string;
    };
  }>;
};

export type {
  Branch,
  BranchMenu,
  Kitchen,
  MarketSnapshot,
  MenuCategory,
  MenuItem,
  OrderDetails,
};

function getPublicApiUrl(runtime: AppRuntimeConfig, path: string) {
  return `${runtime.publicApiUrl}${runtime.apiBasePath}${path}`;
}

function createPublicApiRequestOptions(runtime: AppRuntimeConfig): RequestInit {
  return {
    cache: "no-store",
    headers: {
      "x-dk-market": runtime.market.market,
    },
  };
}

async function readApiResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(`Public API request failed with status ${response.status}`);
  }

  const payload = (await response.json()) as ApiSuccess<T>;
  return payload.data;
}

export async function fetchActiveBranches(
  runtime: AppRuntimeConfig,
): Promise<Branch[]> {
  const response = await fetch(
    getPublicApiUrl(runtime, "/public/branches"),
    createPublicApiRequestOptions(runtime),
  );
  const payload = await readApiResponse<{ branches: Branch[] }>(response);
  return payload.branches;
}

export async function fetchBranchMenu(
  runtime: AppRuntimeConfig,
  branchCode: string,
): Promise<BranchMenu | null> {
  const response = await fetch(
    getPublicApiUrl(
      runtime,
      `/public/branches/${encodeURIComponent(branchCode)}/menu`,
    ),
    createPublicApiRequestOptions(runtime),
  );

  if (response.status === 404) {
    return null;
  }

  return readApiResponse<BranchMenu>(response);
}

export async function fetchOrderDetails(
  runtime: AppRuntimeConfig,
  orderNumber: string,
): Promise<OrderDetails | null> {
  const response = await fetch(
    getPublicApiUrl(
      runtime,
      `/public/orders/${encodeURIComponent(orderNumber)}`,
    ),
    createPublicApiRequestOptions(runtime),
  );

  if (response.status === 404) {
    return null;
  }

  return readApiResponse<OrderDetails>(response);
}
