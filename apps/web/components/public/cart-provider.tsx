"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type CartItem = {
  menuItemId: string;
  name: string;
  priceMinor: number;
  currency: string;
  kitchenId: string;
  kitchenName: string;
  quantity: number;
};

type CartState = {
  outletCode: string;
  outletName: string;
  items: CartItem[];
};

type CartContextValue = {
  items: CartItem[];
  outletCode: string | null;
  outletName: string | null;
  itemCount: number;
  subtotalMinor: number;
  lastAddedItem: CartItem | null;
  sheetOpen: boolean;
  setSheetOpen: (open: boolean) => void;
  /** Hides the bottom cart bar until reopened from the header or a new add-to-cart. */
  bottomDockSuppressed: boolean;
  dismissBottomDock: () => void;
  reopenBottomDock: () => void;
  addItem: (
    outletCode: string,
    outletName: string,
    item: Omit<CartItem, "quantity">,
  ) => void;
  removeItem: (menuItemId: string) => void;
  updateQuantity: (menuItemId: string, quantity: number) => void;
  clearCart: () => void;
};

const STORAGE_KEY = "dk_cart";

const CartContext = createContext<CartContextValue | null>(null);

function loadCart(): CartState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CartState;
  } catch {
    return null;
  }
}

function saveCart(state: CartState | null) {
  try {
    if (state && state.items.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // localStorage unavailable
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartState | null>(null);
  const [lastAddedItem, setLastAddedItem] = useState<CartItem | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [bottomDockSuppressed, setBottomDockSuppressed] = useState(false);

  useEffect(() => {
    const loaded = loadCart();
    setCart(loaded);
    if (loaded && loaded.items.length > 0) {
      setLastAddedItem(loaded.items[loaded.items.length - 1]!);
    }
  }, []);

  useEffect(() => {
    if (!cart || cart.items.length === 0) {
      setBottomDockSuppressed(false);
    }
  }, [cart]);

  useEffect(() => {
    if (cart !== null) {
      saveCart(cart);
    }
  }, [cart]);

  const dismissBottomDock = useCallback(() => {
    setBottomDockSuppressed(true);
    setSheetOpen(false);
  }, []);

  const reopenBottomDock = useCallback(() => {
    setBottomDockSuppressed(false);
  }, []);

  const addItem = useCallback(
    (
      outletCode: string,
      outletName: string,
      item: Omit<CartItem, "quantity">,
    ) => {
      setBottomDockSuppressed(false);
      const cartItem: CartItem = { ...item, quantity: 1 };
      setCart((prev) => {
        if (!prev || prev.outletCode !== outletCode) {
          setLastAddedItem(cartItem);
          return { outletCode, outletName, items: [cartItem] };
        }

        const existing = prev.items.find(
          (i) => i.menuItemId === item.menuItemId,
        );
        if (existing) {
          const updated = { ...existing, quantity: existing.quantity + 1 };
          setLastAddedItem(updated);
          return {
            ...prev,
            items: prev.items.map((i) =>
              i.menuItemId === item.menuItemId ? updated : i,
            ),
          };
        }

        setLastAddedItem(cartItem);
        return { ...prev, items: [...prev.items, cartItem] };
      });
    },
    [],
  );

  const removeItem = useCallback((menuItemId: string) => {
    setCart((prev) => {
      if (!prev) return prev;
      const items = prev.items.filter((i) => i.menuItemId !== menuItemId);
      if (items.length === 0) return null;
      return { ...prev, items };
    });
  }, []);

  const updateQuantity = useCallback((menuItemId: string, quantity: number) => {
    setCart((prev) => {
      if (!prev) return prev;
      if (quantity <= 0) {
        const items = prev.items.filter((i) => i.menuItemId !== menuItemId);
        if (items.length === 0) return null;
        return { ...prev, items };
      }
      return {
        ...prev,
        items: prev.items.map((i) =>
          i.menuItemId === menuItemId ? { ...i, quantity } : i,
        ),
      };
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart(null);
    saveCart(null);
  }, []);

  const items = useMemo(() => cart?.items ?? [], [cart?.items]);

  const itemCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items],
  );

  const subtotalMinor = useMemo(
    () => items.reduce((sum, i) => sum + i.priceMinor * i.quantity, 0),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      outletCode: cart?.outletCode ?? null,
      outletName: cart?.outletName ?? null,
      itemCount,
      subtotalMinor,
      lastAddedItem,
      sheetOpen,
      setSheetOpen,
      bottomDockSuppressed,
      dismissBottomDock,
      reopenBottomDock,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    }),
    [
      items,
      cart?.outletCode,
      cart?.outletName,
      itemCount,
      subtotalMinor,
      lastAddedItem,
      sheetOpen,
      bottomDockSuppressed,
      dismissBottomDock,
      reopenBottomDock,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    ],
  );

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
