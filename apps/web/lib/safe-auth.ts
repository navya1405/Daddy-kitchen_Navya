import { auth } from "@/lib/auth";

type GetSessionOptions = Parameters<typeof auth.api.getSession>[0];
type ServerSession = Awaited<ReturnType<typeof auth.api.getSession>>;

export type SafeSessionResult =
  | { status: "ok"; session: ServerSession }
  | { status: "unavailable"; message: string };

export async function getServerSessionSafely(
  options: GetSessionOptions,
): Promise<SafeSessionResult> {
  try {
    return {
      status: "ok",
      session: await auth.api.getSession(options),
    };
  } catch {
    return {
      status: "unavailable",
      message:
        "Authentication is temporarily unavailable. Check that the database is running and try again.",
    };
  }
}
