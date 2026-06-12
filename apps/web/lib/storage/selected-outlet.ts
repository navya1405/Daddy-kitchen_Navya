import type { Market } from "@repo/shared";

const STORAGE_KEY = "dk.selectedOutlet.v1";
export const SELECTED_OUTLET_COOKIE = "dk_selected_outlet";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_AGE_SECONDS = Math.floor(MAX_AGE_MS / 1000);

function writeCookie(value: string | null) {
  if (typeof document === "undefined") return;
  if (value === null) {
    document.cookie = `${SELECTED_OUTLET_COOKIE}=; path=/; max-age=0; samesite=lax`;
    return;
  }
  document.cookie = `${SELECTED_OUTLET_COOKIE}=${encodeURIComponent(value)}; path=/; max-age=${MAX_AGE_SECONDS}; samesite=lax`;
}

export type SelectedOutlet = {
  version: 1;
  selectedOutletCode: string;
  displayName?: string | null;
  city?: string | null;
  market: Market;
  savedAt: number;
};

function isBrowser(): boolean {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

export function getSelectedOutlet(market: Market): SelectedOutlet | null {
  if (!isBrowser()) return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SelectedOutlet>;
    if (
      parsed.version !== 1 ||
      typeof parsed?.selectedOutletCode !== "string" ||
      (parsed.market !== "UK" && parsed.market !== "IN") ||
      typeof parsed.savedAt !== "number"
    ) {
      return null;
    }
    if (parsed.market !== market) return null;
    if (Date.now() - parsed.savedAt > MAX_AGE_MS) return null;
    return parsed as SelectedOutlet;
  } catch {
    return null;
  }
}

export function setSelectedOutlet(
  code: string,
  market: Market,
  display?: { name?: string | null; city?: string | null },
): void {
  if (!isBrowser()) return;
  try {
    const value: SelectedOutlet = {
      version: 1,
      selectedOutletCode: code,
      displayName: display?.name ?? null,
      city: display?.city ?? null,
      market,
      savedAt: Date.now(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    writeCookie(code);
  } catch {
    /* swallow quota / privacy errors */
  }
}

export function clearSelectedOutlet(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    writeCookie(null);
  } catch {
    /* swallow */
  }
}
