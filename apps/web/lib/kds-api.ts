import type { AppRuntimeConfig } from "@repo/config";
import type { OrderStatus } from "@repo/shared";

import { fetchActiveBranches } from "@/lib/public-api";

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

export type KdsQueueKitchen = {
  id: string;
  name: string;
  status: OrderStatus;
  itemCount: number;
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
  };
  generatedAt: string;
  orders: KdsQueueOrder[];
};

function createMockToken(branchCode: string) {
  return `mock-kds:${branchCode}`;
}

export async function getKdsBranches(
  runtime: KdsRuntimeConfig,
): Promise<KdsBranch[]> {
  return fetchActiveBranches(runtime);
}

export async function createKdsSession(
  runtime: KdsRuntimeConfig,
  input: { branchCode: string; pin: string },
) {
  const branches = await getKdsBranches(runtime);
  const branch = branches.find((entry) => entry.code === input.branchCode);

  if (!branch) {
    throw new Error("Branch not found.");
  }

  if (input.pin.trim().length < 4) {
    throw new Error("Enter a valid branch PIN.");
  }

  return {
    accessToken: createMockToken(branch.code),
    tokenType: "Bearer",
    branch: {
      id: branch.id,
      code: branch.code,
      name: branch.name,
    },
  } satisfies KdsSession;
}

export async function getKdsQueue(runtime: KdsRuntimeConfig, token: string) {
  const branchCode = token.replace("mock-kds:", "");
  const branches = await getKdsBranches(runtime);
  const branch = branches.find((entry) => entry.code === branchCode);

  if (!branch) {
    throw new Error("Unable to restore the KDS shell.");
  }

  return {
    branch: {
      id: branch.id,
      code: branch.code,
      name: branch.name,
    },
    generatedAt: new Date().toISOString(),
    orders: [
      {
        id: `${branch.code}-order-1`,
        orderNumber: `DK-${branch.code.toUpperCase()}-A1`,
        status: "placed",
        guestName: "Guest 01",
        createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
        updatedAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
        itemCount: 3,
        kitchens: [
          {
            id: `${branch.code}-bites`,
            name: "Bites Kitchen",
            status: "placed",
            itemCount: 2,
          },
          {
            id: `${branch.code}-bowls`,
            name: "Bowls Kitchen",
            status: "preparing",
            itemCount: 1,
          },
        ],
      },
      {
        id: `${branch.code}-order-2`,
        orderNumber: `DK-${branch.code.toUpperCase()}-B2`,
        status: "preparing",
        guestName: "Guest 02",
        createdAt: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
        updatedAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
        itemCount: 4,
        kitchens: [
          {
            id: `${branch.code}-indian`,
            name: "Indian Kitchen",
            status: "preparing",
            itemCount: 4,
          },
        ],
      },
      {
        id: `${branch.code}-order-3`,
        orderNumber: `DK-${branch.code.toUpperCase()}-C3`,
        status: "ready",
        guestName: "Guest 03",
        createdAt: new Date(Date.now() - 1000 * 60 * 31).toISOString(),
        updatedAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
        itemCount: 2,
        kitchens: [
          {
            id: `${branch.code}-bites`,
            name: "Bites Kitchen",
            status: "ready",
            itemCount: 2,
          },
        ],
      },
    ],
  } satisfies KdsQueue;
}
