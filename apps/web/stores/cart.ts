"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { MAX_ITEM_QUANTITY } from "@repo/shared";

import { cartModesMatch, type CartMode } from "@/lib/cart-mode";

export type CartItem = {
  menuItemId: string;
  preOrderSlotId?: string | null;
  preOrderSlotItemId?: string | null;
  name: string;
  priceMinor: number;
  currency: string;
  kitchenId: string;
  kitchenName: string;
  note?: string | null;
  quantity: number;
};

type AddItemInput = Omit<CartItem, "quantity"> & { quantity?: number };

type CartState = {
  items: CartItem[];
  outletCode: string | null;
  outletName: string | null;
  mode: CartMode | null;
  lastAddedItem: CartItem | null;
  sheetOpen: boolean;
};

type CartActions = {
  addItem: (
    outletCode: string,
    outletName: string,
    mode: CartMode,
    item: AddItemInput,
  ) => void;
  removeItem: (menuItemId: string) => void;
  updateQuantity: (menuItemId: string, quantity: number) => void;
  updateItemNote: (menuItemId: string, note: string | null) => void;
  clearCart: () => void;
  setSheetOpen: (open: boolean) => void;
};

type CartStore = CartState & CartActions;

const initialState: CartState = {
  items: [],
  outletCode: null,
  outletName: null,
  mode: null,
  lastAddedItem: null,
  sheetOpen: false,
};

/**
 * Pick a sensible `lastAddedItem` after a mutation that may have removed the
 * previously-tracked one. Falls back to the most recent item still in the cart.
 */
function reconcileLastAdded(
  remaining: CartItem[],
  current: CartItem | null,
): CartItem | null {
  if (!current) return remaining[remaining.length - 1] ?? null;
  const stillThere = remaining.find((i) => i.menuItemId === current.menuItemId);
  if (stillThere) return stillThere;
  return remaining[remaining.length - 1] ?? null;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      ...initialState,

      addItem: (outletCode, outletName, mode, input) => {
        set((state) => {
          const qty = input.quantity ?? 1;

          // Switching outlet or fulfillment context replaces the cart.
          if (
            !state.outletCode ||
            state.outletCode !== outletCode ||
            !cartModesMatch(state.mode, mode)
          ) {
            const fresh: CartItem = { ...input, quantity: qty };
            return {
              outletCode,
              outletName,
              mode,
              items: [fresh],
              lastAddedItem: fresh,
            };
          }

          const existing = state.items.find(
            (i) => i.menuItemId === input.menuItemId,
          );
          if (existing) {
            // Clamp to the shared per-item ceiling so repeated "+" taps can't
            // push a single line item past the abuse limit.
            const updated: CartItem = {
              ...existing,
              quantity: Math.min(existing.quantity + qty, MAX_ITEM_QUANTITY),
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
          const items = state.items.filter((i) => i.menuItemId !== menuItemId);
          if (items.length === 0) {
            return { ...initialState, sheetOpen: state.sheetOpen };
          }
          return {
            items,
            lastAddedItem: reconcileLastAdded(items, state.lastAddedItem),
          };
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
            return {
              items,
              lastAddedItem: reconcileLastAdded(items, state.lastAddedItem),
            };
          }
          const clampedQuantity = Math.min(quantity, MAX_ITEM_QUANTITY);
          const items = state.items.map((i) =>
            i.menuItemId === menuItemId
              ? { ...i, quantity: clampedQuantity }
              : i,
          );
          return {
            items,
            lastAddedItem: reconcileLastAdded(items, state.lastAddedItem),
          };
        });
      },

      updateItemNote: (menuItemId, note) => {
        set((state) => ({
          items: state.items.map((i) =>
            i.menuItemId === menuItemId ? { ...i, note: note || null } : i,
          ),
        }));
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
        mode: state.mode,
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

export const useCartOutletCode = () => useCartStore((s) => s.outletCode);

export const useCartOutletName = () => useCartStore((s) => s.outletName);

export const useCartMode = () => useCartStore((s) => s.mode);

export const useCartLastAdded = () => useCartStore((s) => s.lastAddedItem);

export const useCartSheetOpen = () => useCartStore((s) => s.sheetOpen);

export const useSetCartSheetOpen = () => useCartStore((s) => s.setSheetOpen);

export const useClearCart = () => useCartStore((s) => s.clearCart);
