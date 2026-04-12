"use client";

import {
  ArrowRight,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Store,
  UserPlus,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
} from "react";

import type { AdminAuthState } from "@/lib/admin-auth";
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

type AdminRuntimeConfig = {
  market: string;
  currency: string;
  taxMode: string;
  paymentProvider: string;
};

type AdminDashboardProps = {
  runtime: AdminRuntimeConfig;
  initialAuthState: AdminAuthState | null;
};

type AuthMode = "sign-in" | "sign-up";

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

function getRoleLabel(role: AdminAuthState["memberships"][number]["role"]) {
  if (role === "super_admin") {
    return "Super admin";
  }

  if (role === "outlet_admin") {
    return "Outlet admin";
  }

  if (role === "delivery_staff") {
    return "Delivery staff";
  }

  return "Kitchen staff";
}

export function AdminDashboard({
  runtime,
  initialAuthState,
}: AdminDashboardProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("sign-in");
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

  async function refreshAdminPage() {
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
      callbackURL: "/admin",
    });

    if (signInError) {
      setError(signInError.message ?? "Unable to sign in.");
      setIsBusy(false);
      return;
    }

    await refreshAdminPage();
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
      callbackURL: "/admin",
    });

    if (signUpError) {
      setError(signUpError.message ?? "Unable to create the account.");
      setIsBusy(false);
      return;
    }

    await refreshAdminPage();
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

    await refreshAdminPage();
    setIsBusy(false);
  }

  if (!initialAuthState) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[110rem] px-5 py-5 md:px-8 md:py-8 lg:px-12">
        <section className="grid w-full gap-0 border border-border lg:grid-cols-[0.92fr_1.08fr]">
          <div className="editorial-strip flex flex-col justify-between gap-8 p-6 md:p-10 lg:p-14">
            <div className="grid gap-4">
              <div className="flex flex-wrap gap-2">
                <Badge>Admin</Badge>
                <Badge variant="secondary">{runtime.market}</Badge>
                <Badge variant="outline">Better Auth</Badge>
              </div>
              <div className="grid gap-3">
                <p className="editorial-label">Main auth</p>
                <p className="text-3xl leading-tight md:text-4xl">
                  Real sessions now live in `users`, while admin access comes
                  from active `user_memberships`.
                </p>
                <p className="max-w-2xl text-sm leading-7 text-muted-foreground">
                  Sign in with an existing identity or create a new one through
                  Better Auth. This page only unlocks the admin shell when the
                  current user has an active `super_admin` or `outlet_admin`
                  membership in the current market.
                </p>
              </div>
            </div>

            <div className="grid gap-0 border-t border-t-border">
              {[
                "Cookie-backed Better Auth sessions",
                "No seeded auth users or localStorage tokens",
                "Market-aware admin access from DB memberships",
              ].map((item) => (
                <div
                  key={item}
                  className="border-b border-b-border py-4 text-sm uppercase tracking-[0.16em] text-muted-foreground"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>

          <Card className="px-6 py-8 md:px-10 md:py-10 lg:px-14 lg:py-14">
            <CardHeader className="gap-4">
              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={() => setMode("sign-in")}
                  size="sm"
                  type="button"
                  variant={mode === "sign-in" ? "default" : "outline"}
                >
                  <ArrowRight className="size-4" />
                  Sign in
                </Button>
                <Button
                  onClick={() => setMode("sign-up")}
                  size="sm"
                  type="button"
                  variant={mode === "sign-up" ? "default" : "outline"}
                >
                  <UserPlus className="size-4" />
                  Create account
                </Button>
              </div>
              <CardTitle className="max-w-3xl text-5xl leading-[0.92] md:text-6xl">
                {mode === "sign-in" ? "Admin sign in" : "Create identity"}
              </CardTitle>
              <CardDescription>
                {mode === "sign-in"
                  ? "Use an existing Better Auth account. Admin access is granted from the database, not from the sign-in form."
                  : "This creates the auth identity only. Admin access still depends on an active membership record in the database."}
              </CardDescription>
            </CardHeader>

            <CardContent className="grid gap-6">
              <div className="grid gap-3 border border-border bg-surface-high px-4 py-4 text-sm text-muted-foreground">
                <p className="editorial-label">Current market</p>
                <p>
                  {runtime.market} using {runtime.currency}, {runtime.taxMode},
                  and {runtime.paymentProvider}.
                </p>
              </div>

              {mode === "sign-in" ? (
                <form className="grid gap-5" onSubmit={handleSignIn}>
                  <label className="grid gap-2 text-sm">
                    <span className="editorial-label">Email</span>
                    <TextInput
                      autoComplete="username"
                      placeholder="admin@daddyskitchen.com"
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
                      {isBusy ? "Signing in" : "Open admin shell"}
                      <ArrowRight className="size-4" />
                    </Button>
                    <Badge variant="secondary">Market: {runtime.market}</Badge>
                  </div>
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
                      placeholder="amina@daddyskitchen.com"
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

                  <div className="flex flex-wrap items-center gap-3">
                    <Button disabled={isBusy} type="submit">
                      {isBusy ? "Creating account" : "Create account"}
                      <UserPlus className="size-4" />
                    </Button>
                    <Badge variant="secondary">Market: {runtime.market}</Badge>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </section>
      </main>
    );
  }

  const adminMemberships = initialAuthState.memberships.filter(
    (membership) =>
      membership.role === "super_admin" || membership.role === "outlet_admin",
  );
  const screenBacklog = initialAuthState.isGlobalAdmin
    ? [
        {
          title: "Country operations overview",
          description:
            "Landing shell for cross-outlet metrics, staffing review, and market-wide controls.",
        },
        {
          title: "Outlet workspace",
          description:
            "Stable slot for menus, kitchens, and outlet operations under a selected location.",
        },
        {
          title: "Support and exceptions",
          description:
            "Reserved area for order timelines, failed payment reviews, and escalations.",
        },
      ]
    : [
        {
          title: "Outlet operations home",
          description:
            "Branch-level landing shell for opening checks, staffing, and local queue visibility.",
        },
        {
          title: "Menu management",
          description:
            "Space for kitchen, category, and item controls scoped to assigned outlets.",
        },
        {
          title: "Order triage",
          description:
            "Reserved shell for outlet-level lookups, exceptions, and customer support handoff.",
        },
      ];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[110rem] flex-col gap-4 px-5 py-5 md:px-8 md:py-8 lg:px-12">
      <section className="home-shell grid gap-5 px-6 py-7 md:grid-cols-[1.1fr_0.9fr] md:px-8 md:py-8 lg:px-12 lg:py-10">
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-2">
            <Badge>
              {initialAuthState.hasAdminAccess
                ? initialAuthState.isGlobalAdmin
                  ? "Super admin"
                  : "Outlet admin"
                : "Authenticated"}
            </Badge>
            <Badge variant="secondary">{runtime.market}</Badge>
            <Badge variant="outline">Better Auth session</Badge>
          </div>
          <div className="grid gap-3">
            <p className="editorial-label">Admin area</p>
            <h1 className="text-4xl leading-[0.92] sm:text-5xl md:text-6xl">
              {initialAuthState.user.name}
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
              {initialAuthState.hasAdminAccess
                ? "The admin shell is now backed by Better Auth cookies and database memberships, so the frontend no longer depends on custom local tokens."
                : "This user is authenticated, but the active market does not expose an admin membership yet. Add a `super_admin` or `outlet_admin` membership to unlock the admin shell."}
            </p>
          </div>
        </div>

        <Card className="warm-panel px-5 py-5">
          <CardHeader className="gap-3 border-b border-b-border pb-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="editorial-label">Current scope</p>
                <CardTitle className="text-2xl">Session snapshot</CardTitle>
              </div>
              <Button
                disabled={isBusy}
                onClick={handleLogout}
                size="sm"
                variant="outline"
              >
                <LogOut className="size-4" />
                Sign out
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid gap-0 px-0 py-0">
            {[
              ["Email", initialAuthState.user.email],
              ["Market", runtime.market],
              [
                "Admin access",
                initialAuthState.hasAdminAccess ? "Granted" : "Not granted",
              ],
              [
                "Scope",
                initialAuthState.isGlobalAdmin
                  ? "All outlets in this market"
                  : `${initialAuthState.accessibleOutlets.length} assigned outlet(s)`,
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="border-b border-b-border py-3 last:border-b-0"
              >
                <p className="editorial-label">{label}</p>
                <p className="text-base">{value}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="home-shell px-6 py-6 md:px-8 md:py-8">
          <CardHeader className="gap-3 px-0 pb-0">
            <div className="flex items-center gap-3">
              <Store className="size-5 text-muted-foreground" />
              <div>
                <p className="editorial-label">Accessible outlets</p>
                <CardTitle className="text-3xl leading-[0.95] sm:text-4xl">
                  {initialAuthState.hasAdminAccess
                    ? "Ready for outlet-scoped screens"
                    : "Waiting for membership assignment"}
                </CardTitle>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 px-0 pt-5">
            {initialAuthState.accessibleOutlets.length === 0 ? (
              <p className="border border-dashed border-border px-4 py-4 text-sm leading-7 text-muted-foreground">
                No outlets are currently reachable from this session in the
                active market.
              </p>
            ) : (
              initialAuthState.accessibleOutlets.map((outlet) => (
                <div
                  key={outlet.id}
                  className="grid gap-2 border border-border bg-card px-4 py-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{outlet.code}</Badge>
                    <Badge variant={outlet.isActive ? "default" : "outline"}>
                      {outlet.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-lg font-medium">{outlet.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {outlet.city ?? "City not set"}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="home-shell px-6 py-6 md:px-8 md:py-8">
          <CardHeader className="gap-3 px-0 pb-0">
            <div className="flex items-center gap-3">
              <LayoutDashboard className="size-5 text-muted-foreground" />
              <div>
                <p className="editorial-label">Memberships</p>
                <CardTitle className="text-3xl leading-[0.95] sm:text-4xl">
                  Database-backed role view
                </CardTitle>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 px-0 pt-5">
            {initialAuthState.memberships.length === 0 ? (
              <p className="border border-dashed border-border px-4 py-4 text-sm leading-7 text-muted-foreground">
                This user has no active memberships in the current market.
              </p>
            ) : (
              initialAuthState.memberships.map((membership) => (
                <div
                  key={membership.id}
                  className="border border-border bg-card px-4 py-4"
                >
                  <div className="flex flex-wrap gap-2">
                    <Badge>{getRoleLabel(membership.role)}</Badge>
                    <Badge variant="outline">
                      {membership.market ?? runtime.market}
                    </Badge>
                  </div>
                  <p className="mt-2 text-lg font-medium">
                    {membership.outletName ?? "Global market scope"}
                  </p>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    {membership.outletCode
                      ? `${membership.outletCode}${membership.outletCity ? ` • ${membership.outletCity}` : ""}`
                      : "This membership is not tied to one outlet."}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      {initialAuthState.hasAdminAccess ? (
        <section className="grid gap-4 md:grid-cols-3">
          {screenBacklog.map((screen) => (
            <Card key={screen.title} size="sm" className="px-5 py-5">
              <CardHeader className="gap-2 px-0 pb-0">
                <LayoutDashboard className="size-5 text-muted-foreground" />
                <CardTitle>{screen.title}</CardTitle>
              </CardHeader>
              <CardContent className="px-0 pt-3 text-sm leading-7 text-muted-foreground">
                {screen.description}
              </CardContent>
            </Card>
          ))}
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-3">
          <Card size="sm" className="px-5 py-5">
            <CardHeader className="gap-2 px-0 pb-0">
              <ShieldCheck className="size-5 text-muted-foreground" />
              <CardTitle>Identity is separate</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pt-3 text-sm leading-7 text-muted-foreground">
              Better Auth proves who the user is. It does not grant business
              permissions by itself.
            </CardContent>
          </Card>

          <Card size="sm" className="px-5 py-5">
            <CardHeader className="gap-2 px-0 pb-0">
              <Store className="size-5 text-muted-foreground" />
              <CardTitle>Membership grants access</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pt-3 text-sm leading-7 text-muted-foreground">
              Add an active `super_admin` or `outlet_admin` row in
              `user_memberships` for this user.
            </CardContent>
          </Card>

          <Card size="sm" className="px-5 py-5">
            <CardHeader className="gap-2 px-0 pb-0">
              <LayoutDashboard className="size-5 text-muted-foreground" />
              <CardTitle>Admin route stays stable</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pt-3 text-sm leading-7 text-muted-foreground">
              `/admin` remains the entry point while the API auth layer is
              migrated to the new schema.
            </CardContent>
          </Card>
        </section>
      )}

      {adminMemberships.length > 0 ? (
        <section className="grid gap-4 md:grid-cols-3">
          <Card size="sm" className="px-5 py-5">
            <CardHeader className="gap-2 px-0 pb-0">
              <ShieldCheck className="size-5 text-muted-foreground" />
              <CardTitle>Cookie session only</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pt-3 text-sm leading-7 text-muted-foreground">
              The admin shell no longer stores bearer tokens in `localStorage`.
            </CardContent>
          </Card>

          <Card size="sm" className="px-5 py-5">
            <CardHeader className="gap-2 px-0 pb-0">
              <Store className="size-5 text-muted-foreground" />
              <CardTitle>Market-aware authorization</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pt-3 text-sm leading-7 text-muted-foreground">
              Accessible outlets are derived from active memberships filtered to
              the current market.
            </CardContent>
          </Card>

          <Card size="sm" className="px-5 py-5">
            <CardHeader className="gap-2 px-0 pb-0">
              <LayoutDashboard className="size-5 text-muted-foreground" />
              <CardTitle>Ready for API migration</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pt-3 text-sm leading-7 text-muted-foreground">
              The web auth boundary is in place, and the remaining backend authz
              work can now target the new schema directly.
            </CardContent>
          </Card>
        </section>
      ) : null}
    </main>
  );
}
