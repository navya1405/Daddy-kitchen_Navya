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
  useEffect,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

import { authClient } from "@/lib/auth-client";
import { signOut } from "@/lib/sign-out";
import {
  clearFieldError,
  validateEmail,
  validateName,
  validateOtp,
  validatePasswordMatch,
  validateRequired,
} from "@/lib/form-validation";
import { cn } from "@/lib/utils";
import { AccountCreatedSuccessDialog } from "@/components/auth/account-created-success-dialog";
import { FieldError, fieldErrorInputClass } from "@/components/shared/field-error";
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

// OTPs are issued with a 5-minute validity (see `expiresIn: 300` in the
// emailOTP plugin config). Surface that to the user as a live countdown, and
// throttle resends so we stay within the plugin's rate limit (3 per 60s).
const OTP_TTL_SECONDS = 300;
const RESEND_COOLDOWN_SECONDS = 30;

function formatCountdown(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

// `credentials` shows the email/password form for the active mode. The OTP and
// password-reset surfaces are sub-steps the user is routed into and back out of
// without leaving the panel.
type AuthStep = "credentials" | "verify-otp" | "forgot-request" | "forgot-reset";

type VerificationContext = "sign-up" | "sign-in";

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
  initialEmail?: string;
  accountCreatedSuccess?: boolean;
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

type AuthFieldErrors = Record<string, string | undefined>;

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
  initialEmail = "",
  accountCreatedSuccess = false,
}: EmailAuthPanelProps) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  // Set when the backend reports the email has no account (USER_NOT_FOUND).
  // Used to hide the password-reset link — there's nothing to reset.
  const [accountMissing, setAccountMissing] = useState(false);
  const [notice, setNotice] = useState<string | null>(
    accountCreatedSuccess
      ? "Your account was created successfully. Sign in to continue."
      : null,
  );
  const [step, setStep] = useState<AuthStep>("credentials");
  // Email carried into the OTP / reset sub-steps once we know which account
  // they apply to.
  const [pendingEmail, setPendingEmail] = useState("");
  const [verificationContext, setVerificationContext] =
    useState<VerificationContext>("sign-in");
  const [showAccountCreatedSuccess, setShowAccountCreatedSuccess] =
    useState(false);
  const [createdAccountName, setCreatedAccountName] = useState("");
  const [otp, setOtp] = useState("");
  // Epoch (ms) when the current OTP expires / when a resend becomes allowed.
  // `null` deadline means no OTP is in flight. `now` ticks once a second while
  // a code is live so the countdown re-renders.
  const [otpDeadline, setOtpDeadline] = useState<number | null>(null);
  const [resendAvailableAt, setResendAvailableAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [signInForm, setSignInForm] = useState({
    email: initialEmail,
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

  // Tick once a second only while a code is live, so the countdown stays
  // accurate without a permanent timer.
  useEffect(() => {
    if (otpDeadline === null) {
      return;
    }
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [otpDeadline]);

  const otpSecondsLeft =
    otpDeadline === null ? 0 : Math.max(0, Math.ceil((otpDeadline - now) / 1000));
  const otpExpired = otpDeadline !== null && otpSecondsLeft === 0;
  const resendSecondsLeft = Math.max(0, Math.ceil((resendAvailableAt - now) / 1000));

  // Call right after a code is (re)sent: restart the expiry countdown and the
  // resend cooldown from now.
  function startOtpCountdown() {
    const current = Date.now();
    setNow(current);
    setOtpDeadline(current + OTP_TTL_SECONDS * 1000);
    setResendAvailableAt(current + RESEND_COOLDOWN_SECONDS * 1000);
  }

  function clearOtpCountdown() {
    setOtpDeadline(null);
    setResendAvailableAt(0);
  }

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
    setFieldErrors({});
    setNotice(null);
    setAccountMissing(false);
  }

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    resetMessages();

    const nextErrors: AuthFieldErrors = {
      email: validateEmail(signInForm.email),
      password: validateRequired(signInForm.password, "Enter your password."),
    };
    setFieldErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) {
      setIsBusy(false);
      return;
    }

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

      // No account exists for this email: guide the user to sign up instead of
      // offering a password reset (there's nothing to reset).
      if (signInError.code === "USER_NOT_FOUND") {
        setAccountMissing(true);
        setFieldErrors({ email: "No account found for this email. Please create an account." });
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

    const nextErrors: AuthFieldErrors = {
      name: validateName(signUpForm.name),
      email: validateEmail(signUpForm.email),
      password: validateRequired(signUpForm.password, "Create a password."),
      confirmPassword: validatePasswordMatch(
        signUpForm.password,
        signUpForm.confirmPassword,
      ),
    };
    setFieldErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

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

    await beginEmailVerification(signUpForm.email, "sign-up");
    setIsBusy(false);
  }

  // Sends an `email-verification` OTP and switches to the OTP entry step. Used
  // both after an unverified sign-in and from the resend button.
  async function beginEmailVerification(
    email: string,
    context: VerificationContext = "sign-in",
  ) {
    setPendingEmail(email);
    setVerificationContext(context);
    setStep("verify-otp");

    const { error: sendError } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "email-verification",
    });

    if (sendError) {
      setError(sendError.message ?? "Unable to send a verification code.");
      return;
    }

    startOtpCountdown();
    setNotice("We sent a verification code to your email.");
  }

  async function handleVerifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    resetMessages();

    const otpError = validateOtp(otp);
    if (otpError) {
      setFieldErrors({ otp: otpError });
      setIsBusy(false);
      return;
    }

    const { error: verifyError } = await authClient.emailOtp.verifyEmail({
      email: pendingEmail,
      otp,
    });

    if (verifyError) {
      setFieldErrors({
        otp: verifyError.message ?? "That code is invalid or has expired.",
      });
      setIsBusy(false);
      return;
    }

    clearOtpCountdown();

    if (verificationContext === "sign-up") {
      setCreatedAccountName(signUpForm.name.trim());
      setShowAccountCreatedSuccess(true);
      setIsBusy(false);
      return;
    }

    // verifyEmail creates the session on success for returning sign-ins.
    redirectAfterAuth();
    setIsBusy(false);
  }

  async function handleAccountCreatedContinue() {
    setIsBusy(true);
    const email = pendingEmail;

    const { error: signOutError } = await signOut();
    if (signOutError) {
      setError(signOutError.message ?? "Unable to continue to sign in.");
      setIsBusy(false);
      return;
    }

    setShowAccountCreatedSuccess(false);
    setOtp("");
    setStep("credentials");
    resetMessages();

    startTransition(() => {
      router.replace(
        `/login?email=${encodeURIComponent(email)}&accountCreated=1`,
      );
      router.refresh();
    });
    setIsBusy(false);
  }

  async function handleResendOtp() {
    setIsBusy(true);
    resetMessages();

    // Relies on the plugin's built-in rate limit plus the local cooldown that
    // disables this button until `resendAvailableAt`.
    const { error: sendError } = await authClient.emailOtp.sendVerificationOtp({
      email: pendingEmail,
      type: "email-verification",
    });

    if (sendError) {
      setError(sendError.message ?? "Unable to resend the code.");
      setIsBusy(false);
      return;
    }

    startOtpCountdown();
    setNotice("We sent a new verification code to your email.");
    setIsBusy(false);
  }

  async function handleForgotRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    resetMessages();

    const emailError = validateEmail(forgotEmail);
    if (emailError) {
      setFieldErrors({ email: emailError });
      setIsBusy(false);
      return;
    }

    const { error: requestError } = await authClient.forgetPassword.emailOtp({
      email: forgotEmail,
    });

    if (requestError) {
      // No account for this email: stay on this step and tell the user to sign
      // up rather than advancing to a code-entry screen for a code that was
      // never sent.
      if (requestError.code === "USER_NOT_FOUND") {
        setFieldErrors({
          email: "No account found for this email. Please create an account.",
        });
        setIsBusy(false);
        return;
      }

      setError(requestError.message ?? "Unable to send a reset code.");
      setIsBusy(false);
      return;
    }

    setPendingEmail(forgotEmail);
    setStep("forgot-reset");
    startOtpCountdown();
    setNotice("We sent a password reset code to your email.");
    setIsBusy(false);
  }

  async function handleResendResetOtp() {
    setIsBusy(true);
    resetMessages();

    const { error: requestError } = await authClient.forgetPassword.emailOtp({
      email: pendingEmail,
    });

    if (requestError) {
      setError(requestError.message ?? "Unable to resend the reset code.");
      setIsBusy(false);
      return;
    }

    startOtpCountdown();
    setNotice("We sent a new password reset code to your email.");
    setIsBusy(false);
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    resetMessages();

    const nextErrors: AuthFieldErrors = {
      otp: validateOtp(otp),
      resetPassword: validateRequired(
        resetPassword,
        "Enter a new password.",
      ),
    };
    setFieldErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      setIsBusy(false);
      return;
    }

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
    clearOtpCountdown();
    setStep("credentials");
    setOtp("");
    setResetPassword("");
    setSignInForm((current) => ({ ...current, email: pendingEmail }));
    setNotice("Your password has been reset. Please sign in.");
    setIsBusy(false);
  }

  function goToCredentials() {
    resetMessages();
    clearOtpCountdown();
    setStep("credentials");
    setOtp("");
  }

  return (
    <>
      <AccountCreatedSuccessDialog
        open={showAccountCreatedSuccess}
        onContinue={handleAccountCreatedContinue}
        isBusy={isBusy}
        userName={createdAccountName || undefined}
      />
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
                aria-invalid={Boolean(fieldErrors.otp)}
                aria-describedby={
                  fieldErrors.otp ? "auth-otp-error" : undefined
                }
                className={fieldErrorInputClass(Boolean(fieldErrors.otp))}
                onChange={(event) => {
                  setOtp(event.target.value);
                  setFieldErrors((current) => clearFieldError(current, "otp"));
                }}
              />
              <FieldError id="auth-otp-error" message={fieldErrors.otp} />
            </label>

            <OtpCountdown secondsLeft={otpSecondsLeft} expired={otpExpired} />

            {notice ? <Notice>{notice}</Notice> : null}
            {error ? <ErrorBox>{error}</ErrorBox> : null}

            <Button disabled={isBusy || otpExpired} type="submit">
              <MailCheck className="size-4" />
              {isBusy ? "Verifying" : "Verify email"}
            </Button>

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <ResendButton
                disabled={isBusy}
                secondsLeft={resendSecondsLeft}
                onClick={handleResendOtp}
              />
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
              <span
                className={cn(
                  "editorial-label",
                  fieldErrors.email && "text-destructive",
                )}
              >
                Email
              </span>
              <TextInput
                autoComplete="email"
                placeholder="name@example.com"
                type="email"
                value={forgotEmail}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? "auth-forgot-email-error" : undefined
                }
                className={fieldErrorInputClass(Boolean(fieldErrors.email))}
                onChange={(event) => {
                  setForgotEmail(event.target.value);
                  setFieldErrors((current) => clearFieldError(current, "email"));
                }}
              />
              <FieldError
                id="auth-forgot-email-error"
                message={fieldErrors.email}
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
              <span
                className={cn(
                  "editorial-label",
                  fieldErrors.otp && "text-destructive",
                )}
              >
                Reset code
              </span>
              <TextInput
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={otp}
                aria-invalid={Boolean(fieldErrors.otp)}
                aria-describedby={
                  fieldErrors.otp ? "auth-reset-otp-error" : undefined
                }
                className={fieldErrorInputClass(Boolean(fieldErrors.otp))}
                onChange={(event) => {
                  setOtp(event.target.value);
                  setFieldErrors((current) => clearFieldError(current, "otp"));
                }}
              />
              <FieldError id="auth-reset-otp-error" message={fieldErrors.otp} />
            </label>

            <label className="grid gap-2 text-sm">
              <span
                className={cn(
                  "editorial-label",
                  fieldErrors.resetPassword && "text-destructive",
                )}
              >
                New password
              </span>
              <PasswordInput
                autoComplete="new-password"
                placeholder="Create a strong password"
                value={resetPassword}
                aria-invalid={Boolean(fieldErrors.resetPassword)}
                aria-describedby={
                  fieldErrors.resetPassword
                    ? "auth-reset-password-error"
                    : undefined
                }
                className={fieldErrorInputClass(Boolean(fieldErrors.resetPassword))}
                onChange={(event) => {
                  setResetPassword(event.target.value);
                  setFieldErrors((current) =>
                    clearFieldError(current, "resetPassword"),
                  );
                }}
              />
              <FieldError
                id="auth-reset-password-error"
                message={fieldErrors.resetPassword}
              />
            </label>

            <OtpCountdown secondsLeft={otpSecondsLeft} expired={otpExpired} />

            {notice ? <Notice>{notice}</Notice> : null}
            {error ? <ErrorBox>{error}</ErrorBox> : null}

            <Button disabled={isBusy || otpExpired} type="submit">
              <KeyRound className="size-4" />
              {isBusy ? "Resetting" : "Reset password"}
            </Button>

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <ResendButton
                disabled={isBusy}
                secondsLeft={resendSecondsLeft}
                onClick={handleResendResetOtp}
              />
              <button
                className="text-muted-foreground underline-offset-4 hover:underline"
                onClick={goToCredentials}
                type="button"
              >
                Back to sign in
              </button>
            </div>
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
                  <span
                    className={cn(
                      "editorial-label",
                      fieldErrors.email && "text-destructive",
                    )}
                  >
                    Email
                  </span>
                  <TextInput
                    autoComplete="username"
                    placeholder="name@example.com"
                    type="email"
                    value={signInForm.email}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={
                      fieldErrors.email ? "auth-signin-email-error" : undefined
                    }
                    className={fieldErrorInputClass(Boolean(fieldErrors.email))}
                    onChange={(event) => {
                      setAccountMissing(false);
                      setSignInForm((current) => ({
                        ...current,
                        email: event.target.value,
                      }));
                      setFieldErrors((current) =>
                        clearFieldError(current, "email"),
                      );
                    }}
                  />
                  <FieldError
                    id="auth-signin-email-error"
                    message={fieldErrors.email}
                  />
                </label>

                <label className="grid gap-2 text-sm">
                  <span
                    className={cn(
                      "editorial-label",
                      fieldErrors.password && "text-destructive",
                    )}
                  >
                    Password
                  </span>
                  <PasswordInput
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={signInForm.password}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password
                        ? "auth-signin-password-error"
                        : undefined
                    }
                    className={fieldErrorInputClass(
                      Boolean(fieldErrors.password),
                    )}
                    onChange={(event) => {
                      setSignInForm((current) => ({
                        ...current,
                        password: event.target.value,
                      }));
                      setFieldErrors((current) =>
                        clearFieldError(current, "password"),
                      );
                    }}
                  />
                  <FieldError
                    id="auth-signin-password-error"
                    message={fieldErrors.password}
                  />
                </label>

                {notice ? <Notice>{notice}</Notice> : null}
                {error ? <ErrorBox>{error}</ErrorBox> : null}

                <Button disabled={isBusy} type="submit">
                  {isBusy ? "Signing in" : "Continue"}
                  <ArrowRight className="size-4" />
                </Button>

                {accountMissing ? null : (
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
                )}
              </form>
            ) : (
              <form className="grid gap-5" onSubmit={handleSignUp}>
                <label className="grid gap-2 text-sm">
                  <span
                    className={cn(
                      "editorial-label",
                      fieldErrors.name && "text-destructive",
                    )}
                  >
                    Name
                  </span>
                  <TextInput
                    autoComplete="name"
                    placeholder="Amina Khan"
                    value={signUpForm.name}
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={
                      fieldErrors.name ? "auth-signup-name-error" : undefined
                    }
                    className={fieldErrorInputClass(Boolean(fieldErrors.name))}
                    onChange={(event) => {
                      setSignUpForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }));
                      setFieldErrors((current) => clearFieldError(current, "name"));
                    }}
                  />
                  <FieldError
                    id="auth-signup-name-error"
                    message={fieldErrors.name}
                  />
                </label>

                <label className="grid gap-2 text-sm">
                  <span
                    className={cn(
                      "editorial-label",
                      fieldErrors.email && "text-destructive",
                    )}
                  >
                    Email
                  </span>
                  <TextInput
                    autoComplete="email"
                    placeholder="name@example.com"
                    type="email"
                    value={signUpForm.email}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={
                      fieldErrors.email ? "auth-signup-email-error" : undefined
                    }
                    className={fieldErrorInputClass(Boolean(fieldErrors.email))}
                    onChange={(event) => {
                      setSignUpForm((current) => ({
                        ...current,
                        email: event.target.value,
                      }));
                      setFieldErrors((current) =>
                        clearFieldError(current, "email"),
                      );
                    }}
                  />
                  <FieldError
                    id="auth-signup-email-error"
                    message={fieldErrors.email}
                  />
                </label>

                <label className="grid gap-2 text-sm">
                  <span
                    className={cn(
                      "editorial-label",
                      fieldErrors.password && "text-destructive",
                    )}
                  >
                    Password
                  </span>
                  <PasswordInput
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    value={signUpForm.password}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password
                        ? "auth-signup-password-error"
                        : undefined
                    }
                    className={fieldErrorInputClass(
                      Boolean(fieldErrors.password),
                    )}
                    onChange={(event) => {
                      setSignUpForm((current) => ({
                        ...current,
                        password: event.target.value,
                      }));
                      setFieldErrors((current) =>
                        clearFieldError(current, "password"),
                      );
                    }}
                  />
                  <FieldError
                    id="auth-signup-password-error"
                    message={fieldErrors.password}
                  />
                </label>

                <label className="grid gap-2 text-sm">
                  <span
                    className={cn(
                      "editorial-label",
                      fieldErrors.confirmPassword && "text-destructive",
                    )}
                  >
                    Confirm password
                  </span>
                  <PasswordInput
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={signUpForm.confirmPassword}
                    aria-invalid={Boolean(fieldErrors.confirmPassword)}
                    aria-describedby={
                      fieldErrors.confirmPassword
                        ? "auth-signup-confirm-password-error"
                        : undefined
                    }
                    className={fieldErrorInputClass(
                      Boolean(fieldErrors.confirmPassword),
                    )}
                    onChange={(event) => {
                      setSignUpForm((current) => ({
                        ...current,
                        confirmPassword: event.target.value,
                      }));
                      setFieldErrors((current) =>
                        clearFieldError(current, "confirmPassword"),
                      );
                    }}
                  />
                  <FieldError
                    id="auth-signup-confirm-password-error"
                    message={fieldErrors.confirmPassword}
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
    </>
  );

  async function handleLogout() {
    setIsBusy(true);
    resetMessages();

    const { error: signOutError } = await signOut();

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

function OtpCountdown({
  secondsLeft,
  expired,
}: {
  secondsLeft: number;
  expired: boolean;
}) {
  return (
    <p className="text-sm text-destructive">
      {expired
        ? "Your code has expired — request a new one below."
        : `Code expires in ${formatCountdown(secondsLeft)}.`}
    </p>
  );
}

function ResendButton({
  disabled,
  secondsLeft,
  onClick,
}: {
  disabled: boolean;
  secondsLeft: number;
  onClick: () => void;
}) {
  const waiting = secondsLeft > 0;

  return (
    <button
      className="text-muted-foreground underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50"
      disabled={disabled || waiting}
      onClick={onClick}
      type="button"
    >
      {waiting ? `Resend code in ${secondsLeft}s` : "Resend code"}
    </button>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="border border-outline-strong/40 bg-muted px-4 py-3 text-sm text-muted-foreground">
      {children}
    </div>
  );
}
