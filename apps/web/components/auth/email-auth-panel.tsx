"use client";

import Link from "next/link";
import { ArrowRight, LogOut, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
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
  const [signInForm, setSignInForm] = useState({
    email: "",
    password: "",
  });
  const [signUpForm, setSignUpForm] = useState({
    name: "",
    email: "",
    password: "",
  });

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

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setError(null);

    const { error: signInError } = await authClient.signIn.email({
      email: signInForm.email,
      password: signInForm.password,
      callbackURL,
    });

    if (signInError) {
      setError(signInError.message ?? "Unable to sign in.");
      setIsBusy(false);
      return;
    }

    redirectAfterAuth();
    setIsBusy(false);
  }

  async function handleSignUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setError(null);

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

    redirectAfterAuth();
    setIsBusy(false);
  }

  async function handleLogout() {
    setIsBusy(true);
    setError(null);

    const { error: signOutError } = await authClient.signOut();

    if (signOutError) {
      setError(signOutError.message ?? "Unable to sign out.");
      setIsBusy(false);
      return;
    }

    refreshPage();
    setIsBusy(false);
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
                  <TextInput
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    type="password"
                    value={signInForm.password}
                    onChange={(event) =>
                      setSignInForm((current) => ({
                        ...current,
                        password: event.target.value,
                      }))
                    }
                  />
                </label>

                {error ? (
                  <div className="border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    {error}
                  </div>
                ) : null}

                <Button disabled={isBusy} type="submit">
                  {isBusy ? "Signing in" : "Continue"}
                  <ArrowRight className="size-4" />
                </Button>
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
                  <TextInput
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    type="password"
                    value={signUpForm.password}
                    onChange={(event) =>
                      setSignUpForm((current) => ({
                        ...current,
                        password: event.target.value,
                      }))
                    }
                  />
                </label>

                {error ? (
                  <div className="border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    {error}
                  </div>
                ) : null}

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
}
