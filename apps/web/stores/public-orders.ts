"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

const ETA_MS = 30 * 60 * 1000;

export type PlacedOrderLine = {
  name: string;
  quantity: number;
  priceMinor: number;
};

export type PlacedOrder = {
  id: string;
  orderNumber: string;
  outletCode: string;
  outletName: string;
  itemCount: number;
  totalMinor: number;
  currency: string;
  placedAt: number;
  etaAt: number;
  paymentMethodLabel: string;
  fulfillmentSummary: string;
  lines: PlacedOrderLine[];
};

type PublicOrdersState = {
  liveOrder: PlacedOrder | null;
  history: PlacedOrder[];
};

type PublicOrdersActions = {
  placeOrder: (
    input: Omit<PlacedOrder, "id" | "placedAt" | "etaAt" | "orderNumber">,
  ) => string;
  clearLiveOrder: () => void;
};

export type PublicOrdersStore = PublicOrdersState & PublicOrdersActions;

function randomOrderNumber(): string {
  const n = Math.floor(100_000 + Math.random() * 900_000);
  return `DK-${n}`;
}

export const usePublicOrdersStore = create<PublicOrdersStore>()(
  persist(
    (set) => ({
      liveOrder: null,
      history: [],

      placeOrder: (input) => {
        const placedAt = Date.now();
        const order: PlacedOrder = {
          ...input,
          id: `ord_${placedAt}`,
          orderNumber: randomOrderNumber(),
          placedAt,
          etaAt: placedAt + ETA_MS,
        };
        set((s) => ({
          liveOrder: order,
          history: [order, ...s.history].slice(0, 30),
        }));
        return order.orderNumber;
      },

      clearLiveOrder: () => set({ liveOrder: null }),
    }),
    {
      name: "dk-public-orders",
      partialize: (s) => ({ liveOrder: s.liveOrder, history: s.history }),
    },
  ),
);

export const useLiveOrder = () => usePublicOrdersStore((s) => s.liveOrder);

export const useOrderHistory = () => usePublicOrdersStore((s) => s.history);
