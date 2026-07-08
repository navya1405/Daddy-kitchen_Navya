"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
} from "react";

import { FieldError, fieldErrorInputClass } from "@/components/shared/field-error";
import { authClient } from "@/lib/auth-client";
import {
  clearFieldError,
  validateEmail,
  validateRequired,
} from "@/lib/form-validation";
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

type SimpleLoginFieldErrors = {
  email?: string;
  password?: string;
};

type SimpleLoginProps = {
  areaLabel: string;
  marketLabel?: string;
  callbackURL: string;
  title: string;
  description: string;
};

export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Input
      {...props}
      className={cn(AUTH_INPUT_CLASS, className)}
    />
  );
}

export function SimpleLogin({
  areaLabel,
  marketLabel,
  callbackURL,
  title,
  description,
}: SimpleLoginProps) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<SimpleLoginFieldErrors>({});
  const [signInForm, setSignInForm] = useState({
    email: "",
    password: "",
  });

  function refreshPage() {
    startTransition(() => {
      router.refresh();
    });
  }

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: SimpleLoginFieldErrors = {
      email: validateEmail(signInForm.email),
      password: validateRequired(signInForm.password, "Enter your password."),
    };
    setFieldErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) return;

    setIsBusy(true);
    setFormError(null);

    const { error: signInError } = await authClient.signIn.email({
      email: signInForm.email,
      password: signInForm.password,
      callbackURL,
    });

    if (signInError) {
      setFormError(signInError.message ?? "Unable to sign in.");
      setIsBusy(false);
      return;
    }

    refreshPage();
    setIsBusy(false);
  }

  return (
    <Card className="rounded-[var(--radius-overlay)] border border-border bg-card px-6 py-8 shadow-sm md:px-10 md:py-10 lg:px-14 lg:py-14">
      <CardHeader className="gap-4">
        <div className="flex flex-wrap gap-3">
          <Badge>{areaLabel}</Badge>
          {marketLabel && <Badge variant="secondary">{marketLabel}</Badge>}
        </div>
        <CardTitle className="max-w-3xl text-5xl leading-[0.92] md:text-6xl">
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>

      <CardContent className="grid gap-6">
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
                fieldErrors.email ? "simple-login-email-error" : undefined
              }
              className={fieldErrorInputClass(Boolean(fieldErrors.email))}
              onChange={(event) => {
                setSignInForm((current) => ({
                  ...current,
                  email: event.target.value,
                }));
                setFieldErrors((current) => clearFieldError(current, "email"));
              }}
            />
            <FieldError
              id="simple-login-email-error"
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
            <TextInput
              autoComplete="current-password"
              placeholder="Enter your password"
              type="password"
              value={signInForm.password}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "simple-login-password-error" : undefined
              }
              className={fieldErrorInputClass(Boolean(fieldErrors.password))}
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
              id="simple-login-password-error"
              message={fieldErrors.password}
            />
          </label>

          {formError ? (
            <div
              className={cn(
                AUTH_MESSAGE_CLASS,
                "border-destructive/40 bg-destructive/5 text-destructive",
              )}
            >
              {formError}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <Button disabled={isBusy} type="submit">
              {isBusy ? "Signing in" : "Sign in"}
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
