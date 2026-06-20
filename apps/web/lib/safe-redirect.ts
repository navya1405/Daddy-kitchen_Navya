/**
 * Returns a safe internal redirect path, or the fallback when the candidate is
 * missing or points off-site. Guards against open redirects: only same-origin
 * relative paths (a single leading slash, no scheme, no protocol-relative `//`)
 * are accepted.
 */
export function safeInternalPath(
  candidate: string | null | undefined,
  fallback: string,
): string {
  if (typeof candidate !== "string") {
    return fallback;
  }

  const trimmed = candidate.trim();

  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }

  // Reject backslash tricks and any embedded scheme (e.g. "/\evil.com").
  if (trimmed.includes("\\") || /^\/[^/]*:/.test(trimmed)) {
    return fallback;
  }

  return trimmed;
}
