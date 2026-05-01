/**
 * Canonical KDS URL (lowercase avoids Windows/macOS duplicate-path redirect loops
 * when combined with `redirects()` that rewrite `/kds` ↔ `/KDS`).
 */
export const KDS_BASE_PATH = "/kds" as const;
