import { AuthEntryPage } from "@/components/auth/auth-entry-page";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { safeInternalPath } from "@/lib/safe-redirect";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    callbackURL?: string;
    email?: string;
    accountCreated?: string;
  }>;
}) {
  const runtime = await getRequestRuntimeConfig();
  const { callbackURL, email, accountCreated } = await searchParams;
  return (
    <AuthEntryPage
      market={runtime.market.market}
      mode="sign-in"
      callbackURL={safeInternalPath(callbackURL, "/auth/redirect")}
      initialEmail={email?.trim() || undefined}
      accountCreatedSuccess={accountCreated === "1"}
    />
  );
}
