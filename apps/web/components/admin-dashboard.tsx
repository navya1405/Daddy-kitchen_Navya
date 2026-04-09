"use client";

import {
  ArrowRight,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Store,
} from "lucide-react";
import {
  useEffect,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
} from "react";

import {
  getAdminBranches,
  getAdminMe,
  loginAdmin,
  type AdminBranch,
  type AdminRuntimeConfig,
  type AdminSession,
} from "@/lib/admin-api";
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

const sessionStorageKey = "dk-admin-access-token";

type AdminDashboardProps = {
  runtime: AdminRuntimeConfig;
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

function getDefaultAdminEmail(market: string) {
  return market === "IN"
    ? "superadmin.in@demo.daddys"
    : "superadmin.uk@demo.daddys";
}

function getRoleLabel(role?: string) {
  if (role === "country_super_admin") {
    return "Country super admin";
  }

  if (role === "branch_admin") {
    return "Branch admin";
  }

  return "Admin";
}

function getBranchAdminEmailHint(market: string) {
  return market === "IN"
    ? "admin.in.br1@demo.daddys"
    : "admin.uk.br1@demo.daddys";
}

function createAssignedBranch(user: AdminSession["user"]): AdminBranch[] {
  if (!user.branchCode) {
    return [];
  }

  return [
    {
      id: user.branchId ?? user.branchCode,
      code: user.branchCode,
      name: user.branchName ?? user.branchCode,
      city: "Assigned branch",
      isActive: true,
    },
  ];
}

async function buildAdminSessionState(
  runtime: AdminRuntimeConfig,
  accessToken: string,
  fallbackUser?: AdminSession["user"],
) {
  const user = fallbackUser ?? (await getAdminMe(runtime, accessToken)).user;
  const nextSession: AdminSession = {
    accessToken,
    tokenType: "admin",
    user,
  };

  const nextBranches =
    user.role === "country_super_admin"
      ? (await getAdminBranches(runtime, accessToken)).branches
      : createAssignedBranch(user);

  return { nextSession, nextBranches };
}

export function AdminDashboard({ runtime }: AdminDashboardProps) {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [branches, setBranches] = useState<AdminBranch[]>([]);
  const [isBooting, setIsBooting] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    email: getDefaultAdminEmail(runtime.market),
    password: "Demo@1234",
  });

  useEffect(() => {
    let isCancelled = false;

    async function restoreSession() {
      const accessToken = window.localStorage.getItem(sessionStorageKey);

      if (!accessToken) {
        setIsBooting(false);
        return;
      }

      try {
        const { nextSession, nextBranches } = await buildAdminSessionState(
          runtime,
          accessToken,
        );

        if (isCancelled) {
          return;
        }

        setSession(nextSession);
        setBranches(nextBranches);
      } catch (restoreError) {
        if (!isCancelled) {
          window.localStorage.removeItem(sessionStorageKey);
          setSession(null);
          setBranches([]);
          setError(
            restoreError instanceof Error
              ? restoreError.message
              : "Unable to restore the admin session.",
          );
        }
      } finally {
        if (!isCancelled) {
          setIsBooting(false);
        }
      }
    }

    void restoreSession();

    return () => {
      isCancelled = true;
    };
  }, [runtime]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setError(null);

    try {
      const nextSession = await loginAdmin(runtime, form);
      const { nextBranches } = await buildAdminSessionState(
        runtime,
        nextSession.accessToken,
        nextSession.user,
      );

      window.localStorage.setItem(sessionStorageKey, nextSession.accessToken);
      setSession(nextSession);
      setBranches(nextBranches);
    } catch (loginError) {
      setError(
        loginError instanceof Error ? loginError.message : "Unable to sign in.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  function handleLogout() {
    window.localStorage.removeItem(sessionStorageKey);
    setSession(null);
    setBranches([]);
    setError(null);
    setForm((current) => ({
      ...current,
      password: "Demo@1234",
    }));
  }

  const user = session?.user ?? null;
  const screenBacklog =
    user?.role === "country_super_admin"
      ? [
          {
            title: "Multi-branch overview",
            description:
              "Landing shell for metrics, branch switching, and country-level controls.",
          },
          {
            title: "Branch workspace",
            description:
              "Stable slot for menu, kitchens, and staffing screens under a selected branch.",
          },
          {
            title: "Order support surface",
            description:
              "Reserved area for timeline, exceptions, and order detail drawers.",
          },
        ]
      : [
          {
            title: "Branch operations home",
            description:
              "Local branch landing page for opening checks, staffing, and queue visibility.",
          },
          {
            title: "Menu management",
            description:
              "Space for category, item, and availability screens tied to one branch.",
          },
          {
            title: "Order triage",
            description:
              "Reserved shell for branch-level order lookups and exception handling.",
          },
        ];

  if (isBooting) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[110rem] px-5 py-6 md:px-8 md:py-8 lg:px-12">
        <Card className="warm-panel mx-auto w-full max-w-3xl px-8 py-10">
          <CardHeader>
            <Badge>Admin</Badge>
            <CardTitle>Loading admin shell</CardTitle>
            <CardDescription>
              Restoring the current market context and seeded staff session.
            </CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  if (!session || !user) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[110rem] px-5 py-5 md:px-8 md:py-8 lg:px-12">
        <section className="grid w-full gap-0 border border-border lg:grid-cols-[0.92fr_1.08fr]">
          <div className="editorial-strip flex flex-col justify-between gap-8 p-6 md:p-10 lg:p-14">
            <div className="grid gap-4">
              <div className="flex flex-wrap gap-2">
                <Badge>Admin</Badge>
                <Badge variant="secondary">{runtime.market}</Badge>
                <Badge variant="outline">Shell only</Badge>
              </div>
              <div className="grid gap-3">
                <p className="editorial-label">Phase 2</p>
                <p className="text-3xl leading-tight md:text-4xl">
                  Keep seeded access working, but reduce the admin area to a
                  clean frontend starting point.
                </p>
                <p className="max-w-2xl text-sm leading-7 text-muted-foreground">
                  This page is now a lightweight login shell. It keeps
                  market-aware runtime config and seeded staff auth, while
                  leaving the actual admin screens open for the frontend team to
                  build next.
                </p>
              </div>
            </div>

            <div className="grid gap-0 border-t border-t-border">
              {[
                "Seeded email and password login",
                "Role-aware shell for country and branch admins",
                "Accessible branches loaded after sign-in",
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
              <CardTitle className="max-w-3xl text-5xl leading-[0.92] md:text-6xl">
                Admin sign in
              </CardTitle>
              <CardDescription>
                Use the seeded demo users for the active market, then land in a
                role-aware placeholder shell.
              </CardDescription>
            </CardHeader>

            <CardContent className="grid gap-6">
              <div className="grid gap-3 border border-border bg-surface-high px-4 py-4">
                <p className="editorial-label">Seeded access</p>
                <div className="grid gap-3 text-sm text-muted-foreground">
                  <div>
                    <p className="font-medium text-foreground">
                      Country super admin
                    </p>
                    <p>{getDefaultAdminEmail(runtime.market)}</p>
                    <p>Password: Demo@1234</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">
                      Branch admin example
                    </p>
                    <p>{getBranchAdminEmailHint(runtime.market)}</p>
                    <p>Password: Demo@1234</p>
                  </div>
                </div>
              </div>

              <form className="grid gap-5" onSubmit={handleLogin}>
                <label className="grid gap-2 text-sm">
                  <span className="editorial-label">Email</span>
                  <TextInput
                    autoComplete="username"
                    placeholder="admin@demo.daddys"
                    type="email"
                    value={form.email}
                    onChange={(event) =>
                      setForm((current) => ({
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
                    placeholder="Demo@1234"
                    type="password"
                    value={form.password}
                    onChange={(event) =>
                      setForm((current) => ({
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
            </CardContent>
          </Card>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[110rem] flex-col gap-4 px-5 py-5 md:px-8 md:py-8 lg:px-12">
      <section className="home-shell grid gap-5 px-6 py-7 md:grid-cols-[1.1fr_0.9fr] md:px-8 md:py-8 lg:px-12 lg:py-10">
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-2">
            <Badge>{getRoleLabel(user.role)}</Badge>
            <Badge variant="secondary">{runtime.market}</Badge>
            <Badge variant="outline">Frontend shell</Badge>
          </div>
          <div className="grid gap-3">
            <p className="editorial-label">Admin area</p>
            <h1 className="text-4xl leading-[0.92] sm:text-5xl md:text-6xl">
              {user.displayName ?? user.email ?? "Admin user"}
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
              The prototype dashboards are gone. This shell keeps login, market
              context, and branch scope intact so frontend screens can now be
              built on top of a much smaller starting point.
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
              <Button onClick={handleLogout} size="sm" variant="outline">
                <LogOut className="size-4" />
                Sign out
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid gap-0 px-0 py-0">
            {[
              ["Email", user.email ?? "Not provided"],
              ["Role", getRoleLabel(user.role)],
              ["Market", runtime.market],
              ["Branch scope", user.branchCode ?? "All active branches"],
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
                <p className="editorial-label">Accessible branches</p>
                <CardTitle className="text-3xl leading-[0.95] sm:text-4xl">
                  Ready for branch-scoped screens
                </CardTitle>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 px-0 pt-5">
            {branches.length === 0 ? (
              <p className="border border-dashed border-border px-4 py-4 text-sm leading-7 text-muted-foreground">
                This session does not expose branch detail yet.
              </p>
            ) : (
              branches.map((branch) => (
                <div
                  key={branch.id}
                  className="grid gap-2 border border-border bg-card px-4 py-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{branch.code}</Badge>
                    <Badge variant={branch.isActive ? "default" : "outline"}>
                      {branch.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-lg font-medium">{branch.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {branch.city}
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
                <p className="editorial-label">Suggested next screens</p>
                <CardTitle className="text-3xl leading-[0.95] sm:text-4xl">
                  Build on top of this shell
                </CardTitle>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 px-0 pt-5">
            {screenBacklog.map((screen) => (
              <div
                key={screen.title}
                className="border border-border bg-card px-4 py-4"
              >
                <p className="editorial-label">Placeholder</p>
                <p className="mt-2 text-lg font-medium">{screen.title}</p>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  {screen.description}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card size="sm" className="px-5 py-5">
          <CardHeader className="gap-2 px-0 pb-0">
            <ShieldCheck className="size-5 text-muted-foreground" />
            <CardTitle>Auth kept minimal</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pt-3 text-sm leading-7 text-muted-foreground">
            The frontend still depends only on seeded login and branch scope. No
            new auth model was added here.
          </CardContent>
        </Card>

        <Card size="sm" className="px-5 py-5">
          <CardHeader className="gap-2 px-0 pb-0">
            <Store className="size-5 text-muted-foreground" />
            <CardTitle>Route area preserved</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pt-3 text-sm leading-7 text-muted-foreground">
            ` /admin ` remains the stable entry point for country and branch
            admin screen work.
          </CardContent>
        </Card>

        <Card size="sm" className="px-5 py-5">
          <CardHeader className="gap-2 px-0 pb-0">
            <LayoutDashboard className="size-5 text-muted-foreground" />
            <CardTitle>Prototype UI removed</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pt-3 text-sm leading-7 text-muted-foreground">
            Menu CRUD, order drilldown, and branch operations screens can now be
            rebuilt without the previous prototype state machinery.
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
