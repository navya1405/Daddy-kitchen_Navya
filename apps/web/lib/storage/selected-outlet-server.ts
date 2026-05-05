import { cookies } from "next/headers";

import { SELECTED_OUTLET_COOKIE } from "./selected-outlet";

export async function readSelectedOutletCookie(): Promise<string | null> {
  const store = await cookies();
  const value = store.get(SELECTED_OUTLET_COOKIE)?.value;
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
