const STORAGE_KEY = "dk.preorderSelection.v1";
// Pre-order windows are short-lived; don't restore a stale slot indefinitely.
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type PreorderSelection = {
  version: 1;
  date: string;
  slot: string;
  preOrderMode: "advance" | "pay_later";
  savedAt: number;
};

function isBrowser(): boolean {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

export function getPreorderSelection(): Omit<
  PreorderSelection,
  "version" | "savedAt"
> | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PreorderSelection>;
    if (
      parsed.version !== 1 ||
      typeof parsed.date !== "string" ||
      typeof parsed.slot !== "string" ||
      (parsed.preOrderMode !== "advance" && parsed.preOrderMode !== "pay_later") ||
      typeof parsed.savedAt !== "number"
    ) {
      return null;
    }
    if (Date.now() - parsed.savedAt > MAX_AGE_MS) return null;
    return {
      date: parsed.date,
      slot: parsed.slot,
      preOrderMode: parsed.preOrderMode,
    };
  } catch {
    return null;
  }
}

export function setPreorderSelection(selection: {
  date: string;
  slot: string;
  preOrderMode: "advance" | "pay_later";
}): void {
  if (!isBrowser()) return;
  try {
    const value: PreorderSelection = {
      version: 1,
      ...selection,
      savedAt: Date.now(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    /* swallow quota / privacy errors */
  }
}

export function clearPreorderSelection(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* swallow */
  }
}
