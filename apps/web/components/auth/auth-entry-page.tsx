import { EmailAuthPanel } from "@/components/auth/email-auth-panel";

type AuthEntryPageProps = {
  market: string;
  mode: "sign-in" | "sign-up";
  callbackURL?: string;
  initialEmail?: string;
  accountCreatedSuccess?: boolean;
};

export function AuthEntryPage({
  market,
  mode,
  callbackURL = "/auth/redirect",
  initialEmail,
  accountCreatedSuccess = false,
}: AuthEntryPageProps) {
  const isSignIn = mode === "sign-in";

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col px-4 py-6 md:px-8 md:py-12">
      <div className="w-full">
        <EmailAuthPanel
          areaLabel="Customer Account"
          marketLabel={market}
          signedIn={false}
          mode={mode}
          callbackURL={callbackURL}
          title={isSignIn ? "Welcome back" : "Create your account"}
          description={
            isSignIn
              ? "Sign in to continue to your account or staff portal."
              : "Create an account to track orders and manage your details."
          }
          authenticatedTitle="SignedIn"
          authenticatedDescription=""
          initialEmail={initialEmail}
          accountCreatedSuccess={accountCreatedSuccess}
        />
      </div>
    </main>
  );
}
