"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  MailCheck,
  Info,
  UserPlus,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  startTransition,
  useEffect,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

import { FieldError, fieldErrorInputClass } from "@/components/shared/field-error";
import { authClient } from "@/lib/auth-client";
import { validateEmail } from "@/lib/form-validation";
import { signOut } from "@/lib/sign-out";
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
import { Input } from "@/components/ui/input";

const AUTH_INPUT_CLASS =
  "h-12 rounded-[var(--radius-control)] text-base md:text-sm";
const AUTH_MESSAGE_CLASS =
  "rounded-[var(--radius-control)] border px-4 py-3 text-sm";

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

// Password strength rules enforced client-side on sign-up and password reset.
// Each rule carries the copy we surface to the user so the requirements list
// and the submit-time error message stay in sync.
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_RULES = [
  {
    label: `At least ${PASSWORD_MIN_LENGTH} characters`,
    test: (value: string) => value.length >= PASSWORD_MIN_LENGTH,
  },
  {
    label: "One capital letter",
    test: (value: string) => /[A-Z]/.test(value),
  },
  {
    label: "One special character",
    test: (value: string) => /[^A-Za-z0-9]/.test(value),
  },
] as const;

// Returns a user-facing error message when the password fails any rule, or
// null when it satisfies all of them.
function validatePasswordStrength(password: string): string | null {
  const unmet = PASSWORD_RULES.filter((rule) => !rule.test(password));
  if (unmet.length === 0) {
    return null;
  }
  const requirements = unmet.map((rule) => rule.label.toLowerCase()).join(", ");
  return `Password must contain ${requirements}.`;
}

// `credentials` shows the email/password form for the active mode. The OTP and
// password-reset surfaces are sub-steps the user is routed into and back out of
// without leaving the panel.
type AuthStep =
  | "credentials"
  | "verify-otp"
  | "forgot-request"
  | "forgot-reset";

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
  compact?: boolean;
};

function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Input
      {...props}
      className={cn(AUTH_INPUT_CLASS, className)}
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
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-[var(--radius-control)] text-muted-foreground transition-colors hover:text-foreground"
        onClick={() => setShowPassword((current) => !current)}
        type="button"
      >
        {showPassword ? (
          <EyeOff className="size-4" />
        ) : (
          <Eye className="size-4" />
        )}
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
  compact = false,
}: EmailAuthPanelProps) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Set when the backend reports the email has no account (USER_NOT_FOUND).
  // Used to hide the password-reset link — there's nothing to reset.
  const [accountMissing, setAccountMissing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [step, setStep] = useState<AuthStep>("credentials");
  // Email carried into the OTP / reset sub-steps once we know which account
  // they apply to.
  const [pendingEmail, setPendingEmail] = useState("");
  const [otp, setOtp] = useState("");
  // Epoch (ms) when the current OTP expires / when a resend becomes allowed.
  // `null` deadline means no OTP is in flight. `now` ticks once a second while
  // a code is live so the countdown re-renders.
  const [otpDeadline, setOtpDeadline] = useState<number | null>(null);
  const [resendAvailableAt, setResendAvailableAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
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
  const [forgotEmailError, setForgotEmailError] = useState<
    string | undefined
  >();
  const [resetPassword, setResetPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");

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
    otpDeadline === null
      ? 0
      : Math.max(0, Math.ceil((otpDeadline - now) / 1000));
  const otpExpired = otpDeadline !== null && otpSecondsLeft === 0;
  const resendSecondsLeft = Math.max(
    0,
    Math.ceil((resendAvailableAt - now) / 1000),
  );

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
    setNotice(null);
    setAccountMissing(false);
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

      // No account exists for this email: guide the user to sign up instead of
      // offering a password reset (there's nothing to reset).
      if (signInError.code === "USER_NOT_FOUND") {
        setAccountMissing(true);
        setError("No account found for this email. Please create an account.");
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

    const strengthError = validatePasswordStrength(signUpForm.password);
    if (strengthError) {
      setError(strengthError);
      return;
    }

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
      if (signUpError.code === "USER_ALREADY_EXISTS") {
        setSignInForm((current) => ({
          ...current,
          email: signUpForm.email.trim(),
        }));
        setStep("credentials");
        setError("An account already exists for this email. Please sign in.");
        setIsBusy(false);
        return;
      }

      setError(signUpError.message ?? "Unable to create the account.");
      setIsBusy(false);
      return;
    }

    // Acknowledge the account was created, then carry the user into email
    // verification with a message that makes clear signup succeeded (rather
    // than silently swapping to a code-entry screen).
    toast.success("Account created. Check your email to verify it.");
    await beginEmailVerification(
      signUpForm.email,
      "Account created! We sent a verification code to your email to finish setting up your account.",
    );
    setIsBusy(false);
  }

  // Sends an `email-verification` OTP and switches to the OTP entry step. Used
  // both after an unverified sign-in and from the resend button. Callers can
  // override the notice (e.g. sign-up shows an "account created" confirmation).
  async function beginEmailVerification(email: string, noticeText?: string) {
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

    startOtpCountdown();
    setNotice(noticeText ?? "We sent a verification code to your email.");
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
    clearOtpCountdown();
    toast.success("Welcome to Daddy's Kitchen!");
    redirectAfterAuth();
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
    resetMessages();

    const trimmedEmail = forgotEmail.trim();
    const emailError = validateEmail(trimmedEmail);
    setForgotEmailError(emailError);
    if (emailError) return;

    setIsBusy(true);

    const { error: requestError } = await authClient.forgetPassword.emailOtp({
      email: trimmedEmail,
    });

    if (requestError) {
      // No account for this email: stay on this step and tell the user to sign
      // up rather than advancing to a code-entry screen for a code that was
      // never sent.
      if (requestError.code === "USER_NOT_FOUND") {
        setError("No account found for this email. Please create an account.");
        setIsBusy(false);
        return;
      }

      setError(requestError.message ?? "Unable to send a reset code.");
      setIsBusy(false);
      return;
    }

    setForgotEmail(trimmedEmail);
    setPendingEmail(trimmedEmail);
    setStep("forgot-reset");
    startOtpCountdown();
    setNotice(
      `We sent a password reset code to ${trimmedEmail}. Enter it below with your new password.`,
    );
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
    setNotice(
      `We sent a new password reset code to ${pendingEmail}. Enter it below with your new password.`,
    );
    setIsBusy(false);
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    resetMessages();

    const strengthError = validatePasswordStrength(resetPassword);
    if (strengthError) {
      setError(strengthError);
      return;
    }

    if (resetPassword !== resetConfirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsBusy(true);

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
    setResetConfirmPassword("");
    setSignInForm((current) => ({ ...current, email: pendingEmail }));
    setNotice("Your password has been reset. Please sign in.");
    setIsBusy(false);
  }

  function goToCredentials() {
    resetMessages();
    clearOtpCountdown();
    setForgotEmailError(undefined);
    setStep("credentials");
    setOtp("");
    setResetPassword("");
    setResetConfirmPassword("");
  }

  const formGap = compact ? "gap-4" : "gap-5";

  return (
    <Card
      className={cn(
        "rounded-[var(--radius-overlay)] border border-border bg-card shadow-sm",
        compact
          ? "max-h-[90vh] overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 sm:py-6 [&_input]:h-11"
          : "px-6 py-8 md:px-10 md:py-10 lg:px-14 lg:py-14",
      )}
    >
      <CardHeader className={cn(compact ? "gap-2" : "gap-4")}>
        {!compact ? (
          <div className="flex flex-wrap gap-2">
            {areaLabel && <Badge>{areaLabel}</Badge>}
            {marketLabel && <Badge variant="secondary">{marketLabel}</Badge>}
          </div>
        ) : null}
        <CardTitle
          className={cn(
            compact
              ? "max-w-3xl text-3xl leading-tight sm:text-4xl"
              : "max-w-3xl text-5xl leading-[0.92] md:text-6xl",
          )}
        >
          {signedIn ? authenticatedTitle : title}
        </CardTitle>
        {!compact ? (
          <CardDescription>
            {signedIn ? authenticatedDescription : description}
          </CardDescription>
        ) : null}
      </CardHeader>

      <CardContent className={cn("grid", compact ? "gap-4" : "gap-6")}>
        {signedIn ? (
          <div className="grid gap-4">
            {error ? (
              <div
                className={cn(
                  AUTH_MESSAGE_CLASS,
                  "border-destructive/40 bg-destructive/5 text-destructive",
                )}
              >
                {error}
              </div>
            ) : null}

            <Button disabled={isBusy} onClick={handleLogout} variant="outline">
              <LogOut className="size-4" />
              {isBusy ? "Signing out" : "Sign out"}
            </Button>
          </div>
        ) : step === "verify-otp" ? (
          <form className={cn("grid", formGap)} onSubmit={handleVerifyOtp}>
            <p className="text-sm text-muted-foreground">
              Enter the 6-digit code we sent to{" "}
              <span className="font-medium text-foreground">
                {pendingEmail}
              </span>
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
          <form className={cn("grid", formGap)} onSubmit={handleForgotRequest}>
            <p className="text-sm text-muted-foreground">
              Enter your email and we&apos;ll send a code to reset your
              password.
            </p>

            <label className="grid gap-2 text-sm">
              <span className="editorial-label">Email</span>
              <TextInput
                autoComplete="email"
                placeholder="name@example.com"
                type="email"
                value={forgotEmail}
                aria-invalid={Boolean(forgotEmailError)}
                aria-describedby={
                  forgotEmailError ? "forgot-password-email-error" : undefined
                }
                className={fieldErrorInputClass(Boolean(forgotEmailError))}
                onChange={(event) => {
                  setForgotEmail(event.target.value);
                  setForgotEmailError(undefined);
                }}
              />
              <FieldError
                id="forgot-password-email-error"
                message={forgotEmailError}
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
          <form className={cn("grid", formGap)} onSubmit={handleResetPassword}>
            {notice ? (
              <Notice>{notice}</Notice>
            ) : (
              <p className="text-sm text-muted-foreground">
                Enter the code we sent to{" "}
                <span className="font-medium text-foreground">
                  {pendingEmail}
                </span>{" "}
                and choose a new password.
              </p>
            )}

            <label className="grid gap-2 text-sm">
              <span className="editorial-label">Reset code</span>
              <TextInput
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
                className="text-center font-mono text-xl font-semibold tracking-[0.5em] placeholder:font-normal placeholder:tracking-[0.5em] placeholder:text-muted-foreground/50"
              />
              <span className="text-xs text-muted-foreground">
                6-digit code from the email above
              </span>
            </label>

            <div className="grid gap-4 rounded-[var(--radius-control)] border border-border/60 bg-muted/30 p-4">
              <span className="editorial-label text-muted-foreground">
                Set your new password
              </span>

              <label className="grid gap-2 text-sm">
                <span className="editorial-label">New password</span>
                <PasswordInput
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  value={resetPassword}
                  onChange={(event) => setResetPassword(event.target.value)}
                />
                <PasswordRequirements password={resetPassword} />
              </label>

              <label className="grid gap-2 text-sm">
                <span className="editorial-label">Confirm password</span>
                <PasswordInput
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  value={resetConfirmPassword}
                  onChange={(event) =>
                    setResetConfirmPassword(event.target.value)
                  }
                />
              </label>
            </div>

            <OtpCountdown secondsLeft={otpSecondsLeft} expired={otpExpired} />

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
            {!compact ? (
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
            ) : null}

            {mode === "sign-in" ? (
              <form className={cn("grid", formGap)} onSubmit={handleSignIn}>
                <label className="grid gap-2 text-sm">
                  <span className="editorial-label">Email</span>
                  <TextInput
                    autoComplete="username"
                    placeholder="name@example.com"
                    type="email"
                    value={signInForm.email}
                    onChange={(event) => {
                      // A new email could belong to a real account — re-allow
                      // the reset link until the next sign-in attempt says
                      // otherwise.
                      setAccountMissing(false);
                      setSignInForm((current) => ({
                        ...current,
                        email: event.target.value,
                      }));
                    }}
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
              <form className={cn("grid", formGap)} onSubmit={handleSignUp}>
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
                  <PasswordRequirements password={signUpForm.password} />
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

            {compact ? (
              <p className="text-center text-sm text-muted-foreground">
                {mode === "sign-in" ? (
                  <>
                    No account?{" "}
                    <Link
                      href="/signup"
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Create one
                    </Link>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <Link
                      href="/login"
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Sign in
                    </Link>
                  </>
                )}
              </p>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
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
    <div
      className={cn(
        AUTH_MESSAGE_CLASS,
        "border-destructive/40 bg-destructive/5 text-destructive",
      )}
    >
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

// Live checklist that reflects which strength rules the typed password meets.
// Only rendered once the user starts typing so an empty field stays clean.
function PasswordRequirements({ password }: { password: string }) {
  if (password.length === 0) {
    return null;
  }

  return (
    <ul className="grid gap-1 text-xs">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li
            key={rule.label}
            className={cn(
              "flex items-center gap-2",
              met ? "text-emerald-600" : "text-muted-foreground",
            )}
          >
            {met ? <Check className="size-3.5" /> : <X className="size-3.5" />}
            {rule.label}
          </li>
        );
      })}
    </ul>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-[var(--radius-control)] border border-primary-200 bg-primary-50 px-4 py-3.5 text-sm leading-relaxed text-primary-950"
    >
      <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
