/**
 * Canonical KDS URL (lowercase avoids Windows/macOS duplicate-path redirect loops
 * when combined with `redirects()` that rewrite `/kds` ↔ `/KDS`).
 */
export const KDS_BASE_PATH = "/kds" as const;

export const KDS_KITCHEN_INCOMING = `${KDS_BASE_PATH}/incoming` as const;

export const KDS_COUNTER_PATH = `${KDS_BASE_PATH}/counter` as const;
