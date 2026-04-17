"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  menuItemId: string;
  name: string;
  priceMinor: number;
  currency: string;
  kitchenId: string;
  kitchenName: string;
  quantity: number;
};

type AddItemInput = Omit<CartItem, "quantity"> & { quantity?: number };

type CartState = {
  items: CartItem[];
  outletCode: string | null;
  outletName: string | null;
  lastAddedItem: CartItem | null;
  sheetOpen: boolean;
};

type CartActions = {
  addItem: (
    outletCode: string,
    outletName: string,
    item: AddItemInput,
  ) => void;
  removeItem: (menuItemId: string) => void;
  updateQuantity: (menuItemId: string, quantity: number) => void;
  clearCart: () => void;
  setSheetOpen: (open: boolean) => void;
};

type CartStore = CartState & CartActions;

const initialState: CartState = {
  items: [],
  outletCode: null,
  outletName: null,
  lastAddedItem: null,
  sheetOpen: false,
};

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      ...initialState,

      addItem: (outletCode, outletName, input) => {
        set((state) => {
          const qty = input.quantity ?? 1;

          // Switching outlets replaces the cart.
          if (!state.outletCode || state.outletCode !== outletCode) {
            const fresh: CartItem = { ...input, quantity: qty };
            return {
              outletCode,
              outletName,
              items: [fresh],
              lastAddedItem: fresh,
            };
          }

          const existing = state.items.find(
            (i) => i.menuItemId === input.menuItemId,
          );
          if (existing) {
            const updated: CartItem = {
              ...existing,
              quantity: existing.quantity + qty,
            };
            return {
              items: state.items.map((i) =>
                i.menuItemId === input.menuItemId ? updated : i,
              ),
              lastAddedItem: updated,
            };
          }

          const added: CartItem = { ...input, quantity: qty };
          return {
            items: [...state.items, added],
            lastAddedItem: added,
          };
        });
      },

      removeItem: (menuItemId) => {
        set((state) => {
          const items = state.items.filter(
            (i) => i.menuItemId !== menuItemId,
          );
          if (items.length === 0) {
            return { ...initialState, sheetOpen: state.sheetOpen };
          }
          return { items };
        });
      },

      updateQuantity: (menuItemId, quantity) => {
        set((state) => {
          if (quantity <= 0) {
            const items = state.items.filter(
              (i) => i.menuItemId !== menuItemId,
            );
            if (items.length === 0) {
              return { ...initialState, sheetOpen: state.sheetOpen };
            }
            return { items };
          }
          return {
            items: state.items.map((i) =>
              i.menuItemId === menuItemId ? { ...i, quantity } : i,
            ),
          };
        });
      },

      clearCart: () => {
        set((state) => ({ ...initialState, sheetOpen: state.sheetOpen }));
      },

      setSheetOpen: (open) => set({ sheetOpen: open }),
    }),
    {
      name: "dk-cart",
      // Only persist cart contents and outlet meta. UI state (sheetOpen,
      // lastAddedItem) is session-scoped and should reset on reload.
      partialize: (state) => ({
        items: state.items,
        outletCode: state.outletCode,
        outletName: state.outletName,
      }),
    },
  ),
);

// ── Selector hooks ─────────────────────────────────────────────────────
// Prefer narrow selectors in components to avoid unnecessary re-renders.

export const useCartItems = () => useCartStore((s) => s.items);

export const useCartItemCount = () =>
  useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));

export const useCartSubtotalMinor = () =>
  useCartStore((s) =>
    s.items.reduce((sum, i) => sum + i.priceMinor * i.quantity, 0),
  );

export const useCartOutlet = () =>
  useCartStore((s) => ({ code: s.outletCode, name: s.outletName }));
