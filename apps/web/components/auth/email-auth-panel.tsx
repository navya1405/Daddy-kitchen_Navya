"use client";

import Link from "next/link";
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  MailCheck,
  UserPlus,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type AuthMode = "sign-in" | "sign-up";

// `credentials` shows the email/password form for the active mode. The OTP and
// password-reset surfaces are sub-steps the user is routed into and back out of
// without leaving the panel.
type AuthStep = "credentials" | "verify-otp" | "forgot-request" | "forgot-reset";

type EmailAuthPanelProps = {
  areaLabel: string;
  marketLabel: string;
  signedIn: boolean;
  mode?: AuthMode;
  callbackURL: string;
  title: string;
  description: string;
  authenticatedTitle: string;
  authenticatedDescription: string;
};

function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-12 w-full border border-input bg-background px-3 text-sm outline-none transition-colors focus:border-outline-strong",
        props.className,
      )}
    />
  );
}

function PasswordInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="relative">
      <TextInput
        {...props}
        className={cn("pr-12", props.className)}
        type={showPassword ? "text" : "password"}
      />
      <button
        aria-label={showPassword ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
        onClick={() => setShowPassword((current) => !current)}
        type="button"
      >
        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function EmailAuthPanel({
  areaLabel,
  marketLabel,
  signedIn,
  mode = "sign-in",
  callbackURL,
  title,
  description,
  authenticatedTitle,
  authenticatedDescription,
}: EmailAuthPanelProps) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [step, setStep] = useState<AuthStep>("credentials");
  // Email carried into the OTP / reset sub-steps once we know which account
  // they apply to.
  const [pendingEmail, setPendingEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [signInForm, setSignInForm] = useState({
    email: "",
    password: "",
  });
  const [signUpForm, setSignUpForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetPassword, setResetPassword] = useState("");

  function refreshPage() {
    startTransition(() => {
      router.refresh();
    });
  }

  function redirectAfterAuth() {
    startTransition(() => {
      router.replace(callbackURL);
      router.refresh();
    });
  }

  function resetMessages() {
    setError(null);
    setNotice(null);
  }

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    resetMessages();

    const { error: signInError } = await authClient.signIn.email({
      email: signInForm.email,
      password: signInForm.password,
      callbackURL,
    });

    if (signInError) {
      // The mandatory verification gate rejects unverified sign-ins. Route the
      // user to the OTP step and (re)send a verification code.
      if (signInError.code === "EMAIL_NOT_VERIFIED") {
        await beginEmailVerification(signInForm.email);
        setIsBusy(false);
        return;
      }

      setError(signInError.message ?? "Unable to sign in.");
      setIsBusy(false);
      return;
    }

    redirectAfterAuth();
    setIsBusy(false);
  }

  async function handleSignUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    resetMessages();

    if (signUpForm.password !== signUpForm.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsBusy(true);

    // With the verification gate enabled the user is NOT auto-signed-in here;
    // Better Auth sends a verification OTP on sign-up and we collect it next.
    const { error: signUpError } = await authClient.signUp.email({
      name: signUpForm.name,
      email: signUpForm.email,
      password: signUpForm.password,
      callbackURL,
    });

    if (signUpError) {
      setError(signUpError.message ?? "Unable to create the account.");
      setIsBusy(false);
      return;
    }

    await beginEmailVerification(signUpForm.email);
    setIsBusy(false);
  }

  // Sends an `email-verification` OTP and switches to the OTP entry step. Used
  // both after an unverified sign-in and from the resend button.
  async function beginEmailVerification(email: string) {
    setPendingEmail(email);
    setStep("verify-otp");

    const { error: sendError } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "email-verification",
    });

    if (sendError) {
      setError(sendError.message ?? "Unable to send a verification code.");
      return;
    }

    setNotice("We sent a verification code to your email.");
  }

  async function handleVerifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    resetMessages();

    const { error: verifyError } = await authClient.emailOtp.verifyEmail({
      email: pendingEmail,
      otp,
    });

    if (verifyError) {
      setError(verifyError.message ?? "That code is invalid or has expired.");
      setIsBusy(false);
      return;
    }

    // verifyEmail creates the session on success.
    redirectAfterAuth();
    setIsBusy(false);
  }

  async function handleResendOtp() {
    setIsBusy(true);
    resetMessages();

    // Relies on the plugin's built-in rate limit.
    const { error: sendError } = await authClient.emailOtp.sendVerificationOtp({
      email: pendingEmail,
      type: "email-verification",
    });

    if (sendError) {
      setError(sendError.message ?? "Unable to resend the code.");
      setIsBusy(false);
      return;
    }

    setNotice("We sent a new verification code to your email.");
    setIsBusy(false);
  }

  async function handleForgotRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    resetMessages();

    const { error: requestError } = await authClient.forgetPassword.emailOtp({
      email: forgotEmail,
    });

    if (requestError) {
      setError(requestError.message ?? "Unable to send a reset code.");
      setIsBusy(false);
      return;
    }

    setPendingEmail(forgotEmail);
    setStep("forgot-reset");
    setNotice("We sent a password reset code to your email.");
    setIsBusy(false);
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    resetMessages();

    const { error: resetError } = await authClient.emailOtp.resetPassword({
      email: pendingEmail,
      otp,
      password: resetPassword,
    });

    if (resetError) {
      setError(resetError.message ?? "That code is invalid or has expired.");
      setIsBusy(false);
      return;
    }

    // Reset does not create a session; send the user back to sign in.
    setStep("credentials");
    setOtp("");
    setResetPassword("");
    setSignInForm((current) => ({ ...current, email: pendingEmail }));
    setNotice("Your password has been reset. Please sign in.");
    setIsBusy(false);
  }

  function goToCredentials() {
    resetMessages();
    setStep("credentials");
    setOtp("");
  }

  return (
    <Card className="px-6 py-8 md:px-10 md:py-10 lg:px-14 lg:py-14">
      <CardHeader className="gap-4">
        <div className="flex flex-wrap gap-2">
          {areaLabel && <Badge>{areaLabel}</Badge>}
          {marketLabel && <Badge variant="secondary">{marketLabel}</Badge>}
        </div>
        <CardTitle className="max-w-3xl text-5xl leading-[0.92] md:text-6xl">
          {signedIn ? authenticatedTitle : title}
        </CardTitle>
        <CardDescription>
          {signedIn ? authenticatedDescription : description}
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-6">
        {signedIn ? (
          <div className="grid gap-4">
            {error ? (
              <div className="border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            ) : null}

            <Button disabled={isBusy} onClick={handleLogout} variant="outline">
              <LogOut className="size-4" />
              {isBusy ? "Signing out" : "Sign out"}
            </Button>
          </div>
        ) : step === "verify-otp" ? (
          <form className="grid gap-5" onSubmit={handleVerifyOtp}>
            <p className="text-sm text-muted-foreground">
              Enter the 6-digit code we sent to{" "}
              <span className="font-medium text-foreground">{pendingEmail}</span>
              .
            </p>

            <label className="grid gap-2 text-sm">
              <span className="editorial-label">Verification code</span>
              <TextInput
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
              />
            </label>

            {notice ? <Notice>{notice}</Notice> : null}
            {error ? <ErrorBox>{error}</ErrorBox> : null}

            <Button disabled={isBusy} type="submit">
              <MailCheck className="size-4" />
              {isBusy ? "Verifying" : "Verify email"}
            </Button>

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <button
                className="text-muted-foreground underline-offset-4 hover:underline"
                disabled={isBusy}
                onClick={handleResendOtp}
                type="button"
              >
                Resend code
              </button>
              <button
                className="text-muted-foreground underline-offset-4 hover:underline"
                onClick={goToCredentials}
                type="button"
              >
                Back
              </button>
            </div>
          </form>
        ) : step === "forgot-request" ? (
          <form className="grid gap-5" onSubmit={handleForgotRequest}>
            <p className="text-sm text-muted-foreground">
              Enter your email and we&apos;ll send a code to reset your password.
            </p>

            <label className="grid gap-2 text-sm">
              <span className="editorial-label">Email</span>
              <TextInput
                autoComplete="email"
                placeholder="name@example.com"
                type="email"
                value={forgotEmail}
                onChange={(event) => setForgotEmail(event.target.value)}
              />
            </label>

            {notice ? <Notice>{notice}</Notice> : null}
            {error ? <ErrorBox>{error}</ErrorBox> : null}

            <Button disabled={isBusy} type="submit">
              <KeyRound className="size-4" />
              {isBusy ? "Sending code" : "Send reset code"}
            </Button>

            <button
              className="text-sm text-muted-foreground underline-offset-4 hover:underline"
              onClick={goToCredentials}
              type="button"
            >
              Back to sign in
            </button>
          </form>
        ) : step === "forgot-reset" ? (
          <form className="grid gap-5" onSubmit={handleResetPassword}>
            <p className="text-sm text-muted-foreground">
              Enter the code we sent to{" "}
              <span className="font-medium text-foreground">{pendingEmail}</span>{" "}
              and choose a new password.
            </p>

            <label className="grid gap-2 text-sm">
              <span className="editorial-label">Reset code</span>
              <TextInput
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
              />
            </label>

            <label className="grid gap-2 text-sm">
              <span className="editorial-label">New password</span>
              <PasswordInput
                autoComplete="new-password"
                placeholder="Create a strong password"
                value={resetPassword}
                onChange={(event) => setResetPassword(event.target.value)}
              />
            </label>

            {notice ? <Notice>{notice}</Notice> : null}
            {error ? <ErrorBox>{error}</ErrorBox> : null}

            <Button disabled={isBusy} type="submit">
              <KeyRound className="size-4" />
              {isBusy ? "Resetting" : "Reset password"}
            </Button>

            <button
              className="text-sm text-muted-foreground underline-offset-4 hover:underline"
              onClick={goToCredentials}
              type="button"
            >
              Back to sign in
            </button>
          </form>
        ) : (
          <>
            <div className="flex flex-wrap gap-3">
              <Button
                size="sm"
                type="button"
                variant={mode === "sign-in" ? "default" : "outline"}
                asChild
              >
                <Link href="/login">
                  <ArrowRight className="size-4" />
                  Sign in
                </Link>
              </Button>
              <Button
                size="sm"
                type="button"
                variant={mode === "sign-up" ? "default" : "outline"}
                asChild
              >
                <Link href="/signup">
                  <UserPlus className="size-4" />
                  Create account
                </Link>
              </Button>
            </div>

            {mode === "sign-in" ? (
              <form className="grid gap-5" onSubmit={handleSignIn}>
                <label className="grid gap-2 text-sm">
                  <span className="editorial-label">Email</span>
                  <TextInput
                    autoComplete="username"
                    placeholder="name@example.com"
                    type="email"
                    value={signInForm.email}
                    onChange={(event) =>
                      setSignInForm((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                  />
                </label>

                <label className="grid gap-2 text-sm">
                  <span className="editorial-label">Password</span>
                  <PasswordInput
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={signInForm.password}
                    onChange={(event) =>
                      setSignInForm((current) => ({
                        ...current,
                        password: event.target.value,
                      }))
                    }
                  />
                </label>

                {notice ? <Notice>{notice}</Notice> : null}
                {error ? <ErrorBox>{error}</ErrorBox> : null}

                <Button disabled={isBusy} type="submit">
                  {isBusy ? "Signing in" : "Continue"}
                  <ArrowRight className="size-4" />
                </Button>

                <button
                  className="justify-self-start text-sm text-muted-foreground underline-offset-4 hover:underline"
                  onClick={() => {
                    resetMessages();
                    setForgotEmail(signInForm.email);
                    setStep("forgot-request");
                  }}
                  type="button"
                >
                  Forgot your password?
                </button>
              </form>
            ) : (
              <form className="grid gap-5" onSubmit={handleSignUp}>
                <label className="grid gap-2 text-sm">
                  <span className="editorial-label">Name</span>
                  <TextInput
                    autoComplete="name"
                    placeholder="Amina Khan"
                    value={signUpForm.name}
                    onChange={(event) =>
                      setSignUpForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                  />
                </label>

                <label className="grid gap-2 text-sm">
                  <span className="editorial-label">Email</span>
                  <TextInput
                    autoComplete="email"
                    placeholder="name@example.com"
                    type="email"
                    value={signUpForm.email}
                    onChange={(event) =>
                      setSignUpForm((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                  />
                </label>

                <label className="grid gap-2 text-sm">
                  <span className="editorial-label">Password</span>
                  <PasswordInput
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    value={signUpForm.password}
                    onChange={(event) =>
                      setSignUpForm((current) => ({
                        ...current,
                        password: event.target.value,
                      }))
                    }
                  />
                </label>

                <label className="grid gap-2 text-sm">
                  <span className="editorial-label">Confirm password</span>
                  <PasswordInput
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={signUpForm.confirmPassword}
                    onChange={(event) =>
                      setSignUpForm((current) => ({
                        ...current,
                        confirmPassword: event.target.value,
                      }))
                    }
                  />
                </label>

                {notice ? <Notice>{notice}</Notice> : null}
                {error ? <ErrorBox>{error}</ErrorBox> : null}

                <Button disabled={isBusy} type="submit">
                  {isBusy ? "Creating account" : "Create account"}
                  <UserPlus className="size-4" />
                </Button>
              </form>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );

  async function handleLogout() {
    setIsBusy(true);
    resetMessages();

    const { error: signOutError } = await authClient.signOut();

    if (signOutError) {
      setError(signOutError.message ?? "Unable to sign out.");
      setIsBusy(false);
      return;
    }

    refreshPage();
    setIsBusy(false);
  }
}

function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <div className="border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
      {children}
    </div>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="border border-outline-strong/40 bg-muted px-4 py-3 text-sm text-muted-foreground">
      {children}
    </div>
  );
}
