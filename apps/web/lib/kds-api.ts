import type { AppRuntimeConfig } from "@repo/config";
import type { OrderStatus } from "@repo/shared";

import { fetchActiveOutlets } from "@/lib/public-api";

type KdsRuntimeConfig = Pick<
  AppRuntimeConfig,
  "publicApiUrl" | "apiBasePath" | "market"
>;

export type KdsOutlet = {
  id: string;
  code: string;
  name: string;
  city?: string;
  address?: string;
};

export type KdsSession = {
  accessToken: string;
  tokenType: string;
  outlet: {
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
  outlet: {
    id: string;
    code: string;
    name: string;
  };
  generatedAt: string;
  orders: KdsQueueOrder[];
};

function createMockToken(outletCode: string) {
  return `mock-kds:${outletCode}`;
}

export async function getKdsOutlets(
  runtime: KdsRuntimeConfig,
): Promise<KdsOutlet[]> {
  const outlets = await fetchActiveOutlets(runtime);

  return outlets.map((outlet) => ({
    id: outlet.id,
    code: outlet.code,
    name: outlet.name,
    city: outlet.city ?? undefined,
    address: outlet.address ?? undefined,
  }));
}

export async function createKdsSession(
  runtime: KdsRuntimeConfig,
  input: { outletCode: string; pin: string },
) {
  const outlets = await getKdsOutlets(runtime);
  const outlet = outlets.find((entry) => entry.code === input.outletCode);

  if (!outlet) {
    throw new Error("Outlet not found.");
  }

  if (input.pin.trim().length < 4) {
    throw new Error("Enter a valid outlet PIN.");
  }

  return {
    accessToken: createMockToken(outlet.code),
    tokenType: "Bearer",
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name,
    },
  } satisfies KdsSession;
}

export async function getKdsQueue(runtime: KdsRuntimeConfig, token: string) {
  const outletCode = token.replace("mock-kds:", "");
  const outlets = await getKdsOutlets(runtime);
  const outlet = outlets.find((entry) => entry.code === outletCode);

  if (!outlet) {
    throw new Error("Unable to restore the KDS shell.");
  }

  return {
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name,
    },
    generatedAt: new Date().toISOString(),
    orders: [
      {
        id: `${outlet.code}-order-1`,
        orderNumber: `DK-${outlet.code.toUpperCase()}-A1`,
        status: "placed",
        guestName: "Guest 01",
        createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
        updatedAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
        itemCount: 3,
        kitchens: [
          {
            id: `${outlet.code}-bites`,
            name: "Bites Kitchen",
            status: "placed",
            itemCount: 2,
          },
          {
            id: `${outlet.code}-bowls`,
            name: "Bowls Kitchen",
            status: "preparing",
            itemCount: 1,
          },
        ],
      },
      {
        id: `${outlet.code}-order-2`,
        orderNumber: `DK-${outlet.code.toUpperCase()}-B2`,
        status: "preparing",
        guestName: "Guest 02",
        createdAt: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
        updatedAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
        itemCount: 4,
        kitchens: [
          {
            id: `${outlet.code}-indian`,
            name: "Indian Kitchen",
            status: "preparing",
            itemCount: 4,
          },
        ],
      },
      {
        id: `${outlet.code}-order-3`,
        orderNumber: `DK-${outlet.code.toUpperCase()}-C3`,
        status: "ready",
        guestName: "Guest 03",
        createdAt: new Date(Date.now() - 1000 * 60 * 31).toISOString(),
        updatedAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
        itemCount: 2,
        kitchens: [
          {
            id: `${outlet.code}-bites`,
            name: "Bites Kitchen",
            status: "ready",
            itemCount: 2,
          },
        ],
      },
    ],
  } satisfies KdsQueue;
}
