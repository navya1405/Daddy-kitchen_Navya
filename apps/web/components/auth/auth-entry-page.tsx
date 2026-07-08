import { EmailAuthPanel } from "@/components/auth/email-auth-panel";

type AuthEntryPageProps = {
  market: string;
  mode: "sign-in" | "sign-up";
  callbackURL?: string;
};

export function AuthEntryPage({
  market,
  mode,
  callbackURL = "/auth/redirect",
}: AuthEntryPageProps) {
  const isSignIn = mode === "sign-in";

  return (
    <div className="auth-entry-surface mx-auto flex w-full max-w-2xl min-h-0 flex-1 flex-col justify-center overflow-hidden px-4 py-4 sm:px-6">
      <div className="w-full">
        <EmailAuthPanel
          areaLabel="Customer Account"
          marketLabel={market}
          signedIn={false}
          mode={mode}
          callbackURL={callbackURL}
          compact
          title={isSignIn ? "Welcome back" : "Create your account"}
          description={
            isSignIn
              ? "Sign in to continue to your account or staff portal."
              : "Create an account to track orders and manage your details."
          }
          authenticatedTitle="SignedIn"
          authenticatedDescription=""
        />
      </div>
    </div>
  );
}
