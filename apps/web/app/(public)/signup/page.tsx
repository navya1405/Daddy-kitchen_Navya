import { AuthEntryPage } from "@/components/auth/auth-entry-page";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function SignupPage() {
  const runtime = await getRequestRuntimeConfig();
  return <AuthEntryPage market={runtime.market.market} mode="sign-up" />;
}
