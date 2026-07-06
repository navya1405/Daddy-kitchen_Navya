/**
 * Extract a human-readable message from an unknown error thrown by a mutation
 * or fetch. The API client interceptor (see `lib/api/client.ts`) already turns
 * axios failures into plain `Error`s carrying a friendly message, so in practice
 * this returns `error.message`; the fallback covers non-Error throws.
 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  if (typeof error === "string" && error.trim().length > 0) {
    return error;
  }
  return fallback;
}
