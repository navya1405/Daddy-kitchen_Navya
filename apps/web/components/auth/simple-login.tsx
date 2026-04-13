"use client";

import { ArrowRight, LogOut } from "lucide-react";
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

type SimpleLoginProps = {
  areaLabel: string;
  marketLabel?: string;
  callbackURL: string;
  title: string;
  description: string;
};

// Extracted text input component for reusability
export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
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

export function SimpleLogin({
  areaLabel,
  marketLabel,
  callbackURL,
  title,
  description,
}: SimpleLoginProps) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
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

    refreshPage();
    setIsBusy(false);
  }

  return (
    <Card className="px-6 py-8 md:px-10 md:py-10 lg:px-14 lg:py-14">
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
