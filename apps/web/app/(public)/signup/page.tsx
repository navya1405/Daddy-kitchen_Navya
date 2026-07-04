import { AuthEntryPage } from "@/components/auth/auth-entry-page";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function SignupPage() {
  const runtime = await getRequestRuntimeConfig();
  // Land new customers on the home page after account creation, not the
  // role-based /auth/redirect landing (which routes them to their account page).
  return (
    <AuthEntryPage
      market={runtime.market.market}
      mode="sign-up"
      callbackURL="/"
    />
  );
}
