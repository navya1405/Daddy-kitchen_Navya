"use client";

import { authClient } from "@/lib/auth-client";
import { useCartStore } from "@/stores/cart";

type SignOutResult = Awaited<ReturnType<typeof authClient.signOut>>;

/**
 * Sign out and clear any client-side state that must not leak across users.
 *
 * The cart is persisted in localStorage (`dk-cart`), so a plain
 * `authClient.signOut()` would leave the previous user's cart in place when a
 * different user logs in on the same browser. Always sign out through this
 * helper so the cart is reset as part of the logout flow.
 */
export async function signOut(
  ...args: Parameters<typeof authClient.signOut>
): Promise<SignOutResult> {
  const result = await authClient.signOut(...args);
  useCartStore.getState().clearCart();
  return result;
}
