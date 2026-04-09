"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { KeyRound, Package, RefreshCw, Store, UserRound } from "lucide-react";

import {
  createCategory,
  createMenuItem,
  deleteCategory,
  deleteMenuItem,
  getAdminBranches,
  getAdminMe,
  getAdminOrderDetail,
  getAdminOverview,
  loginAdmin,
  updateBranchPin,
  updateCategory,
  updateKitchenActive,
  updateMenuItem,
  updateMenuItemAvailability,
  type AdminBranch,
  type AdminCategory,
  type AdminMenuItem,
  type AdminOrderDetail,
  type AdminOverview,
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
const adminRefreshIntervalMs = 15_000;

type AdminDashboardProps = {
  runtime: AdminRuntimeConfig;
};

type CategoryDraft = {
  name: string;
  slug: string;
  sortOrder: string;
  isActive: boolean;
};

type ItemDraft = {
  name: string;
  slug: string;
  description: string;
  priceMinor: string;
  sortOrder: string;
  categoryId: string;
  isAvailable: boolean;
};

function createCategoryDraft(category: AdminCategory): CategoryDraft {
  return {
    name: category.name,
    slug: category.slug,
    sortOrder: String(category.sortOrder),
    isActive: category.isActive,
  };
}

function createItemDraft(item: AdminMenuItem): ItemDraft {
  return {
    name: item.name,
    slug: item.slug,
    description: item.description ?? "",
    priceMinor: String(item.priceMinor),
    sortOrder: String(item.sortOrder),
    categoryId: item.categoryId,
    isAvailable: item.isAvailable,
  };
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatCurrency(valueMinor: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(valueMinor / 100);
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getStatusVariant(status: string) {
  if (status === "ready" || status === "completed") {
    return "default";
  }

  if (status === "preparing") {
    return "outline";
  }

  return "secondary";
}

function FieldLabel({ label, helper }: { label: string; helper?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="editorial-label">{label}</span>
      {helper ? (
        <span className="text-xs leading-5 text-muted-foreground">
          {helper}
        </span>
      ) : null}
    </div>
  );
}

function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-11 w-full border border-input bg-background px-3 text-sm outline-none transition-colors focus:border-outline-strong",
        props.className,
      )}
    />
  );
}

function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "min-h-28 w-full border border-input bg-background px-3 py-3 text-sm outline-none transition-colors focus:border-outline-strong",
        props.className,
      )}
    />
  );
}

function SelectInput(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        "h-11 w-full border border-input bg-background px-3 text-sm outline-none transition-colors focus:border-outline-strong",
        props.className,
      )}
    />
  );
}

export function AdminDashboard({ runtime }: AdminDashboardProps) {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [branches, setBranches] = useState<AdminBranch[]>([]);
  const [selectedBranchCode, setSelectedBranchCode] = useState("");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderDetail | null>(
    null,
  );
  const [isBooting, setIsBooting] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [loginForm, setLoginForm] = useState({
    email:
      runtime.market === "IN"
        ? "superadmin.in@demo.daddys"
        : "superadmin.uk@demo.daddys",
    password: "Demo@1234",
  });

  const [categoryForm, setCategoryForm] = useState({
    kitchenId: "",
    name: "",
    slug: "",
    sortOrder: "0",
    isActive: true,
  });

  const [itemForm, setItemForm] = useState({
    kitchenId: "",
    categoryId: "",
    name: "",
    slug: "",
    description: "",
    priceMinor: "",
    sortOrder: "0",
    isAvailable: true,
  });

  const [pinForm, setPinForm] = useState({ pin: "" });
  const [categoryDrafts, setCategoryDrafts] = useState<
    Record<string, CategoryDraft>
  >({});
  const [itemDrafts, setItemDrafts] = useState<Record<string, ItemDraft>>({});
  const sessionRef = useRef<AdminSession | null>(null);
  const selectedBranchCodeRef = useRef(selectedBranchCode);
  const selectedOrderRef = useRef<AdminOrderDetail | null>(null);

  const categories = useMemo(
    () => overview?.kitchens.flatMap((kitchen) => kitchen.categories) ?? [],
    [overview],
  );

  const activeBranch = useMemo(
    () => branches.find((branch) => branch.code === selectedBranchCode) ?? null,
    [branches, selectedBranchCode],
  );

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    selectedBranchCodeRef.current = selectedBranchCode;
  }, [selectedBranchCode]);

  useEffect(() => {
    selectedOrderRef.current = selectedOrder;
  }, [selectedOrder]);

  useEffect(() => {
    if (!overview) {
      return;
    }

    const nextCategoryDrafts = Object.fromEntries(
      categories.map((category) => [
        category.id,
        createCategoryDraft(category),
      ]),
    );
    const nextItemDrafts = Object.fromEntries(
      categories.flatMap((category) =>
        category.menuItems.map((item) => [item.id, createItemDraft(item)]),
      ),
    );

    setCategoryDrafts(nextCategoryDrafts);
    setItemDrafts(nextItemDrafts);

    const firstKitchen = overview.kitchens[0];
    const firstCategory = firstKitchen?.categories[0] ?? categories[0];

    setCategoryForm((current) => ({
      ...current,
      kitchenId: overview.kitchens.some(
        (kitchen) => kitchen.id === current.kitchenId,
      )
        ? current.kitchenId
        : (firstKitchen?.id ?? ""),
    }));

    setItemForm((current) => {
      const kitchenId = overview.kitchens.some(
        (kitchen) => kitchen.id === current.kitchenId,
      )
        ? current.kitchenId
        : (firstKitchen?.id ?? "");
      const kitchenCategories =
        overview.kitchens.find((kitchen) => kitchen.id === kitchenId)
          ?.categories ?? [];
      const categoryId = kitchenCategories.some(
        (category) => category.id === current.categoryId,
      )
        ? current.categoryId
        : (kitchenCategories[0]?.id ?? firstCategory?.id ?? "");

      return {
        ...current,
        kitchenId,
        categoryId,
      };
    });
  }, [categories, overview]);

  const refreshBranch = useCallback(
    async (
      currentSession = sessionRef.current,
      branchCode = selectedBranchCodeRef.current,
      options?: { preserveSelectedOrder?: boolean },
    ) => {
      if (!currentSession || !branchCode) {
        return;
      }

      setIsBusy(true);
      setError(null);

      try {
        const nextOverview = await getAdminOverview(
          runtime,
          currentSession.accessToken,
          branchCode,
        );
        setOverview(nextOverview);
        if (!options?.preserveSelectedOrder) {
          setSelectedOrder(null);
        }
      } catch (branchError) {
        setError(
          branchError instanceof Error
            ? branchError.message
            : "Unable to load branch overview.",
        );
      } finally {
        setIsBusy(false);
      }
    },
    [runtime],
  );

  useEffect(() => {
    if (!session || !selectedBranchCode) {
      return;
    }

    const interval = window.setInterval(() => {
      void refreshBranch(session, selectedBranchCode, {
        preserveSelectedOrder: true,
      });

      const currentSelectedOrder = selectedOrderRef.current;

      if (currentSelectedOrder) {
        void getAdminOrderDetail(
          runtime,
          session.accessToken,
          selectedBranchCode,
          currentSelectedOrder.id,
        )
          .then((response) => {
            setSelectedOrder(response.order);
          })
          .catch(() => {
            setSelectedOrder(null);
          });
      }
    }, adminRefreshIntervalMs);

    return () => {
      window.clearInterval(interval);
    };
  }, [refreshBranch, runtime, selectedBranchCode, session]);

  const hydrateSession = useCallback(
    async (token: string) => {
      setIsBooting(true);
      setError(null);

      try {
        const me = await getAdminMe(runtime, token);
        const nextSession = {
          accessToken: token,
          tokenType: "Bearer",
          user: me.user,
        };

        setSession(nextSession);

        if (me.user.role === "country_super_admin") {
          const branchResponse = await getAdminBranches(runtime, token);
          setBranches(branchResponse.branches);

          const nextBranchCode =
            selectedBranchCodeRef.current || branchResponse.branches[0]?.code || "";

          setSelectedBranchCode(nextBranchCode);
          if (nextBranchCode) {
            await refreshBranch(nextSession, nextBranchCode);
          } else {
            setOverview(null);
          }
        } else {
          const branchCode = me.user.branchCode ?? "";
          setBranches(
            branchCode
              ? [
                  {
                    id: me.user.branchId ?? branchCode,
                    code: branchCode,
                    name: me.user.branchName ?? branchCode,
                    city: "Branch scope",
                    isActive: true,
                  },
                ]
              : [],
          );
          setSelectedBranchCode(branchCode);

          if (branchCode) {
            await refreshBranch(nextSession, branchCode);
          } else {
            setOverview(null);
          }
        }
      } catch (sessionError) {
        window.localStorage.removeItem(sessionStorageKey);
        setSession(null);
        setOverview(null);
        setSelectedOrder(null);
        setBranches([]);
        setSelectedBranchCode("");
        setError(
          sessionError instanceof Error
            ? sessionError.message
            : "Unable to restore admin session.",
        );
      } finally {
        setIsBooting(false);
      }
    },
    [refreshBranch, runtime],
  );

  useEffect(() => {
    const token = window.localStorage.getItem(sessionStorageKey);

    if (!token) {
      setIsBooting(false);
      return;
    }

    void hydrateSession(token);
  }, [hydrateSession]);

  function patchCategoryDraft(
    categoryId: string,
    updater: (draft: CategoryDraft) => CategoryDraft,
  ) {
    setCategoryDrafts((current) => {
      const existing = current[categoryId];
      if (!existing) {
        return current;
      }

      return {
        ...current,
        [categoryId]: updater(existing),
      };
    });
  }

  function patchItemDraft(
    itemId: string,
    updater: (draft: ItemDraft) => ItemDraft,
  ) {
    setItemDrafts((current) => {
      const existing = current[itemId];
      if (!existing) {
        return current;
      }

      return {
        ...current,
        [itemId]: updater(existing),
      };
    });
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setError(null);
    setMessage(null);

    try {
      const nextSession = await loginAdmin(runtime, loginForm);
      window.localStorage.setItem(sessionStorageKey, nextSession.accessToken);
      await hydrateSession(nextSession.accessToken);
      setMessage("Admin session active.");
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
    setSelectedBranchCode("");
    setOverview(null);
    setSelectedOrder(null);
    setMessage("Session cleared.");
    setError(null);
  }

  async function runAction(
    action: () => Promise<void>,
    successMessage: string,
  ) {
    setIsBusy(true);
    setError(null);
    setMessage(null);

    try {
      await action();
      setMessage(successMessage);
      await refreshBranch();
    } catch (actionError) {
      setError(
        actionError instanceof Error ? actionError.message : "Request failed.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  async function handleOrderSelect(orderId: string) {
    if (!session || !selectedBranchCode) {
      return;
    }

    setIsBusy(true);
    setError(null);

    try {
      const response = await getAdminOrderDetail(
        runtime,
        session.accessToken,
        selectedBranchCode,
        orderId,
      );
      setSelectedOrder(response.order);
    } catch (detailError) {
      setError(
        detailError instanceof Error
          ? detailError.message
          : "Unable to load order detail.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  const categoryOptionsForItem =
    overview?.kitchens.find((kitchen) => kitchen.id === itemForm.kitchenId)
      ?.categories ?? [];

  if (isBooting) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[96rem] px-5 py-8 md:px-8 lg:px-12">
        <Card className="warm-panel mx-auto w-full max-w-3xl px-8 py-10">
          <CardHeader>
            <Badge variant="outline">Admin</Badge>
            <CardTitle>Loading dashboard</CardTitle>
            <CardDescription>
              Restoring the current session and branch context.
            </CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[96rem] px-5 py-5 md:px-8 md:py-8 lg:px-12">
        <section className="grid w-full gap-0 border border-border lg:grid-cols-[0.88fr_1.12fr]">
          <div className="editorial-strip flex flex-col justify-between gap-8 p-6 md:p-10 lg:p-14">
            <div className="grid gap-3">
              <div className="flex flex-wrap gap-2">
                <Badge>Admin</Badge>
                <Badge variant="secondary">{runtime.market}</Badge>
                <Badge variant="outline">{runtime.currency}</Badge>
              </div>
              <p className="editorial-label">Seeded access</p>
              <p className="text-3xl leading-tight md:text-4xl">
                Country and branch admins sign into the same control surface,
                then inherit the branch scope allowed by the token.
              </p>
            </div>
            <div className="grid gap-0 border-t border-t-border">
              {[
                "Seeded email and password authentication",
                "Country-scoped branch visibility",
                "Branch-safe menu and KDS controls",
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
              <p className="editorial-label">Phase 5</p>
              <CardTitle className="max-w-3xl text-5xl leading-[0.92] md:text-6xl">
                Admin login
              </CardTitle>
              <CardDescription>
                Use the seeded demo credentials from the v0 plan. The default
                values already match the active market deployment.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="grid gap-5" onSubmit={handleLogin}>
                <div className="grid gap-2">
                  <FieldLabel label="Email" />
                  <TextInput
                    type="email"
                    value={loginForm.email}
                    onChange={(event) =>
                      setLoginForm((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <FieldLabel label="Password" />
                  <TextInput
                    type="password"
                    value={loginForm.password}
                    onChange={(event) =>
                      setLoginForm((current) => ({
                        ...current,
                        password: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" disabled={isBusy}>
                    <UserRound data-icon="inline-start" />
                    {isBusy ? "Signing in" : "Sign in"}
                  </Button>
                  <Badge variant="secondary">Demo password: Demo@1234</Badge>
                </div>
                {error ? <p className="text-sm text-accent">{error}</p> : null}
              </form>
            </CardContent>
          </Card>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[110rem] flex-col gap-4 px-4 py-4 md:px-8 md:py-8 lg:px-12">
      <section className="home-shell grid gap-6 px-5 py-5 md:px-8 md:py-8 lg:grid-cols-[0.78fr_1.22fr] lg:px-10">
        <div className="grid gap-5 border-b border-b-border pb-5 lg:border-r lg:border-b-0 lg:pr-8 lg:pb-0">
          <div className="flex flex-wrap gap-2">
            <Badge>
              {session.user.role === "country_super_admin"
                ? "Country admin"
                : "Branch admin"}
            </Badge>
            <Badge variant="secondary">{runtime.market}</Badge>
            <Badge variant="outline">{runtime.taxMode}</Badge>
            <Badge variant="outline">{runtime.paymentProvider}</Badge>
          </div>
          <div className="grid gap-3">
            <p className="editorial-label">Control Surface</p>
            <h1 className="text-4xl leading-[0.92] md:text-5xl">
              {session.user.role === "country_super_admin"
                ? "Country super admin dashboard"
                : "Branch admin dashboard"}
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground">
              Signed in as {session.user.displayName} ({session.user.email}).
              The dashboard is wired to seeded admin auth, branch-scoped menu
              management, KDS PIN rotation, and basic order visibility.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() => void refreshBranch()}
              disabled={isBusy || !selectedBranchCode}
            >
              <RefreshCw data-icon="inline-start" />
              Refresh branch
            </Button>
            <Button variant="ghost" onClick={handleLogout}>
              Log out
            </Button>
          </div>
          {message ? (
            <p className="text-sm text-muted-foreground">{message}</p>
          ) : null}
          {error ? <p className="text-sm text-accent">{error}</p> : null}
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {[
            {
              label: "Branch scope",
              value: overview?.branch.code ?? activeBranch?.code ?? "Select",
              description: overview?.branch.name ?? "Choose a branch context",
              icon: Store,
            },
            {
              label: "Active orders",
              value: String(overview?.metrics.activeOrdersCount ?? 0),
              description: "Placed, preparing, and ready orders",
              icon: Package,
            },
            {
              label: "Menu items",
              value: String(overview?.metrics.menuItemsCount ?? 0),
              description: `${overview?.metrics.availableItemsCount ?? 0} available now`,
              icon: RefreshCw,
            },
            {
              label: "KDS access",
              value: "PIN",
              description: "Branch-wide KDS entry control",
              icon: KeyRound,
            },
          ].map((stat) => {
            const Icon = stat.icon;

            return (
              <Card key={stat.label} size="sm" className="warm-panel px-4 py-4">
                <CardHeader className="gap-3">
                  <Badge variant="outline" className="w-fit">
                    <Icon data-icon="inline-start" />
                    {stat.label}
                  </Badge>
                  <CardTitle className="text-3xl">{stat.value}</CardTitle>
                  <CardDescription>{stat.description}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[18rem_minmax(0,1fr)]">
        <Card className="px-5 py-5">
          <CardHeader className="gap-3">
            <p className="editorial-label">Branch context</p>
            <CardTitle className="text-2xl">Branches</CardTitle>
            <CardDescription>
              Country admins can switch branch scope. Branch admins are pinned
              to their assigned branch.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {session.user.role === "country_super_admin" ? (
              <SelectInput
                value={selectedBranchCode}
                onChange={(event) => {
                  const nextCode = event.target.value;
                  setSelectedBranchCode(nextCode);
                  void refreshBranch(session, nextCode);
                }}
              >
                <option value="">Select a branch</option>
                {branches.map((branch) => (
                  <option key={branch.code} value={branch.code}>
                    {branch.code} · {branch.name}
                  </option>
                ))}
              </SelectInput>
            ) : (
              <div className="border border-border p-4">
                <p className="editorial-label">{session.user.branchCode}</p>
                <p className="mt-2 text-lg">{session.user.branchName}</p>
              </div>
            )}

            {branches.map((branch) => (
              <button
                key={branch.code}
                type="button"
                onClick={() => {
                  setSelectedBranchCode(branch.code);
                  void refreshBranch(session, branch.code);
                }}
                className={cn(
                  "grid gap-1 border px-3 py-3 text-left transition-colors",
                  selectedBranchCode === branch.code
                    ? "border-outline-strong bg-surface-high"
                    : "border-border bg-transparent",
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="editorial-label">{branch.code}</span>
                  <Badge variant={branch.isActive ? "default" : "secondary"}>
                    {branch.isActive ? "active" : "inactive"}
                  </Badge>
                </div>
                <span className="text-sm">{branch.name}</span>
                <span className="text-xs text-muted-foreground">
                  {branch.city}
                </span>
              </button>
            ))}
          </CardContent>
        </Card>

        {overview ? (
          <div className="grid gap-4">
            <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
              <Card className="px-5 py-5">
                <CardHeader className="gap-3">
                  <p className="editorial-label">Branch overview</p>
                  <CardTitle>{overview.branch.name}</CardTitle>
                  <CardDescription>
                    {overview.branch.city} · {overview.branch.address}
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-3 md:grid-cols-3">
                  {[
                    ["Kitchens", overview.metrics.kitchensCount],
                    ["Categories", overview.metrics.categoriesCount],
                    ["Menu items", overview.metrics.menuItemsCount],
                  ].map(([label, value]) => (
                    <div key={label} className="border border-border p-4">
                      <p className="editorial-label">{label}</p>
                      <p className="mt-3 text-3xl">{value}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="px-5 py-5">
                <CardHeader className="gap-3">
                  <p className="editorial-label">KDS PIN</p>
                  <CardTitle>Rotate branch PIN</CardTitle>
                  <CardDescription>
                    Update the branch-wide 4 digit PIN used for phase 6 KDS
                    entry.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form
                    className="grid gap-4"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void runAction(async () => {
                        await updateBranchPin(
                          runtime,
                          session.accessToken,
                          overview.branch.code,
                          pinForm.pin,
                        );
                        setPinForm({ pin: "" });
                      }, "KDS PIN updated.");
                    }}
                  >
                    <div className="grid gap-2">
                      <FieldLabel
                        label="New PIN"
                        helper="Use a 4 digit numeric code."
                      />
                      <TextInput
                        value={pinForm.pin}
                        maxLength={4}
                        pattern="\d{4}"
                        onChange={(event) =>
                          setPinForm({
                            pin: event.target.value
                              .replace(/\D/g, "")
                              .slice(0, 4),
                          })
                        }
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={isBusy || pinForm.pin.length !== 4}
                    >
                      <KeyRound data-icon="inline-start" />
                      Update PIN
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </section>

            <section className="grid gap-4 2xl:grid-cols-[1.08fr_0.92fr]">
              <Card className="px-5 py-5">
                <CardHeader className="gap-3">
                  <p className="editorial-label">Kitchen controls</p>
                  <CardTitle>Kitchens and categories</CardTitle>
                  <CardDescription>
                    Toggle kitchens, create categories, and update existing
                    category metadata.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <div className="grid gap-3">
                    {overview.kitchens.map((kitchen) => (
                      <div
                        key={kitchen.id}
                        className="border border-border p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="editorial-label">{kitchen.slug}</p>
                            <p className="mt-1 text-xl">{kitchen.name}</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Badge
                              variant={
                                kitchen.isActive ? "default" : "secondary"
                              }
                            >
                              {kitchen.isActive ? "active" : "inactive"}
                            </Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() =>
                                void runAction(async () => {
                                  await updateKitchenActive(
                                    runtime,
                                    session.accessToken,
                                    overview.branch.code,
                                    kitchen.id,
                                    !kitchen.isActive,
                                  );
                                }, `${kitchen.name} updated.`)
                              }
                            >
                              {kitchen.isActive
                                ? "Pause kitchen"
                                : "Activate kitchen"}
                            </Button>
                          </div>
                        </div>

                        <div className="mt-4 grid gap-3">
                          {kitchen.categories.map((category) => {
                            const draft = categoryDrafts[category.id];
                            if (!draft) {
                              return null;
                            }

                            return (
                              <div
                                key={category.id}
                                className="grid gap-3 border-t border-t-border pt-4"
                              >
                                <div className="grid gap-3 md:grid-cols-3">
                                  <div className="grid gap-2">
                                    <FieldLabel label="Category name" />
                                    <TextInput
                                      value={draft.name}
                                      onChange={(event) =>
                                        patchCategoryDraft(
                                          category.id,
                                          (current) => ({
                                            ...current,
                                            name: event.target.value,
                                          }),
                                        )
                                      }
                                    />
                                  </div>
                                  <div className="grid gap-2">
                                    <FieldLabel label="Slug" />
                                    <TextInput
                                      value={draft.slug}
                                      onChange={(event) =>
                                        patchCategoryDraft(
                                          category.id,
                                          (current) => ({
                                            ...current,
                                            slug: slugify(event.target.value),
                                          }),
                                        )
                                      }
                                    />
                                  </div>
                                  <div className="grid gap-2">
                                    <FieldLabel label="Sort order" />
                                    <TextInput
                                      value={draft.sortOrder}
                                      onChange={(event) =>
                                        patchCategoryDraft(
                                          category.id,
                                          (current) => ({
                                            ...current,
                                            sortOrder:
                                              event.target.value.replace(
                                                /\D/g,
                                                "",
                                              ),
                                          }),
                                        )
                                      }
                                    />
                                  </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  <Button
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() =>
                                      void runAction(async () => {
                                        await updateCategory(
                                          runtime,
                                          session.accessToken,
                                          category.id,
                                          {
                                            name: draft.name,
                                            slug: draft.slug,
                                            sortOrder: Number(
                                              draft.sortOrder || 0,
                                            ),
                                            isActive: draft.isActive,
                                          },
                                        );
                                      }, `${category.name} saved.`)
                                    }
                                  >
                                    Save category
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={isBusy}
                                    onClick={() =>
                                      patchCategoryDraft(
                                        category.id,
                                        (current) => ({
                                          ...current,
                                          isActive: !current.isActive,
                                        }),
                                      )
                                    }
                                  >
                                    {draft.isActive
                                      ? "Set inactive"
                                      : "Set active"}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    disabled={isBusy}
                                    onClick={() =>
                                      void runAction(async () => {
                                        await deleteCategory(
                                          runtime,
                                          session.accessToken,
                                          category.id,
                                        );
                                      }, `${category.name} deleted.`)
                                    }
                                  >
                                    Delete category
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border border-border p-4">
                    <p className="editorial-label mb-4">Create category</p>
                    <form
                      className="grid gap-3"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void runAction(async () => {
                          await createCategory(
                            runtime,
                            session.accessToken,
                            overview.branch.code,
                            {
                              kitchenId: categoryForm.kitchenId,
                              name: categoryForm.name,
                              slug: categoryForm.slug,
                              sortOrder: Number(categoryForm.sortOrder || 0),
                              isActive: categoryForm.isActive,
                            },
                          );
                          setCategoryForm((current) => ({
                            ...current,
                            name: "",
                            slug: "",
                            sortOrder: "0",
                          }));
                        }, "Category created.");
                      }}
                    >
                      <div className="grid gap-3 md:grid-cols-4">
                        <div className="grid gap-2">
                          <FieldLabel label="Kitchen" />
                          <SelectInput
                            value={categoryForm.kitchenId}
                            onChange={(event) =>
                              setCategoryForm((current) => ({
                                ...current,
                                kitchenId: event.target.value,
                              }))
                            }
                          >
                            {overview.kitchens.map((kitchen) => (
                              <option key={kitchen.id} value={kitchen.id}>
                                {kitchen.name}
                              </option>
                            ))}
                          </SelectInput>
                        </div>
                        <div className="grid gap-2">
                          <FieldLabel label="Name" />
                          <TextInput
                            value={categoryForm.name}
                            onChange={(event) =>
                              setCategoryForm((current) => ({
                                ...current,
                                name: event.target.value,
                                slug:
                                  current.slug || slugify(event.target.value),
                              }))
                            }
                          />
                        </div>
                        <div className="grid gap-2">
                          <FieldLabel label="Slug" />
                          <TextInput
                            value={categoryForm.slug}
                            onChange={(event) =>
                              setCategoryForm((current) => ({
                                ...current,
                                slug: slugify(event.target.value),
                              }))
                            }
                          />
                        </div>
                        <div className="grid gap-2">
                          <FieldLabel label="Sort order" />
                          <TextInput
                            value={categoryForm.sortOrder}
                            onChange={(event) =>
                              setCategoryForm((current) => ({
                                ...current,
                                sortOrder: event.target.value.replace(
                                  /\D/g,
                                  "",
                                ),
                              }))
                            }
                          />
                        </div>
                      </div>
                      <Button
                        type="submit"
                        disabled={isBusy || !categoryForm.kitchenId}
                      >
                        Create category
                      </Button>
                    </form>
                  </div>
                </CardContent>
              </Card>

              <Card className="px-5 py-5">
                <CardHeader className="gap-3">
                  <p className="editorial-label">Menu items</p>
                  <CardTitle>Menu item CRUD and availability</CardTitle>
                  <CardDescription>
                    Edit price, category assignment, item content, and quick
                    availability from one branch view.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <div className="grid gap-3">
                    {categories.map((category) =>
                      category.menuItems.map((item) => {
                        const draft = itemDrafts[item.id];
                        if (!draft) {
                          return null;
                        }

                        return (
                          <div
                            key={item.id}
                            className="border border-border p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="editorial-label">
                                  {category.name}
                                </p>
                                <p className="mt-1 text-xl">{item.name}</p>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <Badge
                                  variant={
                                    item.isAvailable ? "default" : "secondary"
                                  }
                                >
                                  {item.isAvailable ? "available" : "paused"}
                                </Badge>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void runAction(async () => {
                                      await updateMenuItemAvailability(
                                        runtime,
                                        session.accessToken,
                                        item.id,
                                        !item.isAvailable,
                                      );
                                    }, `${item.name} availability updated.`)
                                  }
                                >
                                  {item.isAvailable ? "Disable" : "Enable"}
                                </Button>
                              </div>
                            </div>

                            <div className="mt-4 grid gap-3 md:grid-cols-2">
                              <div className="grid gap-2">
                                <FieldLabel label="Name" />
                                <TextInput
                                  value={draft.name}
                                  onChange={(event) =>
                                    patchItemDraft(item.id, (current) => ({
                                      ...current,
                                      name: event.target.value,
                                    }))
                                  }
                                />
                              </div>
                              <div className="grid gap-2">
                                <FieldLabel label="Slug" />
                                <TextInput
                                  value={draft.slug}
                                  onChange={(event) =>
                                    patchItemDraft(item.id, (current) => ({
                                      ...current,
                                      slug: slugify(event.target.value),
                                    }))
                                  }
                                />
                              </div>
                              <div className="grid gap-2">
                                <FieldLabel
                                  label="Price minor"
                                  helper={`Display currency: ${runtime.currency}`}
                                />
                                <TextInput
                                  value={draft.priceMinor}
                                  onChange={(event) =>
                                    patchItemDraft(item.id, (current) => ({
                                      ...current,
                                      priceMinor: event.target.value.replace(
                                        /\D/g,
                                        "",
                                      ),
                                    }))
                                  }
                                />
                              </div>
                              <div className="grid gap-2">
                                <FieldLabel label="Category" />
                                <SelectInput
                                  value={draft.categoryId}
                                  onChange={(event) =>
                                    patchItemDraft(item.id, (current) => ({
                                      ...current,
                                      categoryId: event.target.value,
                                    }))
                                  }
                                >
                                  {categories.map((option) => (
                                    <option key={option.id} value={option.id}>
                                      {option.name}
                                    </option>
                                  ))}
                                </SelectInput>
                              </div>
                            </div>
                            <div className="mt-3 grid gap-2">
                              <FieldLabel label="Description" />
                              <TextArea
                                value={draft.description}
                                onChange={(event) =>
                                  patchItemDraft(item.id, (current) => ({
                                    ...current,
                                    description: event.target.value,
                                  }))
                                }
                              />
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                disabled={isBusy}
                                onClick={() =>
                                  void runAction(async () => {
                                    await updateMenuItem(
                                      runtime,
                                      session.accessToken,
                                      item.id,
                                      {
                                        categoryId: draft.categoryId,
                                        name: draft.name,
                                        slug: draft.slug,
                                        description: draft.description,
                                        priceMinor: Number(
                                          draft.priceMinor || 0,
                                        ),
                                        sortOrder: Number(draft.sortOrder || 0),
                                        isAvailable: draft.isAvailable,
                                      },
                                    );
                                  }, `${item.name} saved.`)
                                }
                              >
                                Save item
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={isBusy}
                                onClick={() =>
                                  void runAction(async () => {
                                    await deleteMenuItem(
                                      runtime,
                                      session.accessToken,
                                      item.id,
                                    );
                                  }, `${item.name} deleted.`)
                                }
                              >
                                Delete item
                              </Button>
                            </div>
                          </div>
                        );
                      }),
                    )}
                  </div>

                  <div className="border border-border p-4">
                    <p className="editorial-label mb-4">Create menu item</p>
                    <form
                      className="grid gap-3"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void runAction(async () => {
                          await createMenuItem(
                            runtime,
                            session.accessToken,
                            overview.branch.code,
                            {
                              kitchenId: itemForm.kitchenId,
                              categoryId: itemForm.categoryId,
                              name: itemForm.name,
                              slug: itemForm.slug,
                              description: itemForm.description,
                              priceMinor: Number(itemForm.priceMinor || 0),
                              sortOrder: Number(itemForm.sortOrder || 0),
                              isAvailable: itemForm.isAvailable,
                            },
                          );
                          setItemForm((current) => ({
                            ...current,
                            name: "",
                            slug: "",
                            description: "",
                            priceMinor: "",
                            sortOrder: "0",
                          }));
                        }, "Menu item created.");
                      }}
                    >
                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="grid gap-2">
                          <FieldLabel label="Kitchen" />
                          <SelectInput
                            value={itemForm.kitchenId}
                            onChange={(event) =>
                              setItemForm((current) => {
                                const nextKitchenId = event.target.value;
                                const nextCategories =
                                  overview.kitchens.find(
                                    (kitchen) => kitchen.id === nextKitchenId,
                                  )?.categories ?? [];

                                return {
                                  ...current,
                                  kitchenId: nextKitchenId,
                                  categoryId: nextCategories[0]?.id ?? "",
                                };
                              })
                            }
                          >
                            {overview.kitchens.map((kitchen) => (
                              <option key={kitchen.id} value={kitchen.id}>
                                {kitchen.name}
                              </option>
                            ))}
                          </SelectInput>
                        </div>
                        <div className="grid gap-2">
                          <FieldLabel label="Category" />
                          <SelectInput
                            value={itemForm.categoryId}
                            onChange={(event) =>
                              setItemForm((current) => ({
                                ...current,
                                categoryId: event.target.value,
                              }))
                            }
                          >
                            {categoryOptionsForItem.map((category) => (
                              <option key={category.id} value={category.id}>
                                {category.name}
                              </option>
                            ))}
                          </SelectInput>
                        </div>
                        <div className="grid gap-2">
                          <FieldLabel label="Item name" />
                          <TextInput
                            value={itemForm.name}
                            onChange={(event) =>
                              setItemForm((current) => ({
                                ...current,
                                name: event.target.value,
                                slug:
                                  current.slug || slugify(event.target.value),
                              }))
                            }
                          />
                        </div>
                        <div className="grid gap-2">
                          <FieldLabel label="Slug" />
                          <TextInput
                            value={itemForm.slug}
                            onChange={(event) =>
                              setItemForm((current) => ({
                                ...current,
                                slug: slugify(event.target.value),
                              }))
                            }
                          />
                        </div>
                        <div className="grid gap-2">
                          <FieldLabel label="Price minor" />
                          <TextInput
                            value={itemForm.priceMinor}
                            onChange={(event) =>
                              setItemForm((current) => ({
                                ...current,
                                priceMinor: event.target.value.replace(
                                  /\D/g,
                                  "",
                                ),
                              }))
                            }
                          />
                        </div>
                        <div className="grid gap-2">
                          <FieldLabel label="Sort order" />
                          <TextInput
                            value={itemForm.sortOrder}
                            onChange={(event) =>
                              setItemForm((current) => ({
                                ...current,
                                sortOrder: event.target.value.replace(
                                  /\D/g,
                                  "",
                                ),
                              }))
                            }
                          />
                        </div>
                      </div>
                      <div className="grid gap-2">
                        <FieldLabel label="Description" />
                        <TextArea
                          value={itemForm.description}
                          onChange={(event) =>
                            setItemForm((current) => ({
                              ...current,
                              description: event.target.value,
                            }))
                          }
                        />
                      </div>
                      <Button
                        type="submit"
                        disabled={
                          isBusy || !itemForm.kitchenId || !itemForm.categoryId
                        }
                      >
                        Create menu item
                      </Button>
                    </form>
                  </div>
                </CardContent>
              </Card>
            </section>

            <section className="grid gap-4 lg:grid-cols-[0.94fr_1.06fr]">
              <Card className="px-5 py-5">
                <CardHeader className="gap-3">
                  <p className="editorial-label">Orders</p>
                  <CardTitle>Order list</CardTitle>
                  <CardDescription>
                    Recent branch orders with detail drilldown for item and
                    status history review.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-3">
                  {overview.recentOrders.map((order) => (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => void handleOrderSelect(order.id)}
                      className={cn(
                        "grid gap-2 border px-4 py-4 text-left transition-colors",
                        selectedOrder?.id === order.id
                          ? "border-outline-strong bg-surface-high"
                          : "border-border",
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="editorial-label">{order.orderNumber}</p>
                        <Badge variant={getStatusVariant(order.status)}>
                          {order.status}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-lg">{order.guestName}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatCurrency(order.totalMinor, order.currency)}
                        </p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </button>
                  ))}
                </CardContent>
              </Card>

              <Card className="px-5 py-5">
                <CardHeader className="gap-3">
                  <p className="editorial-label">Order detail</p>
                  <CardTitle>
                    {selectedOrder
                      ? selectedOrder.orderNumber
                      : "Select an order"}
                  </CardTitle>
                  <CardDescription>
                    Basic admin detail view with kitchen routing and status
                    history.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                  {selectedOrder ? (
                    <>
                      <div className="grid gap-3 md:grid-cols-3">
                        {[
                          ["Guest", selectedOrder.guestName],
                          ["Payment", selectedOrder.paymentProvider],
                          [
                            "Total",
                            formatCurrency(
                              selectedOrder.totalMinor,
                              selectedOrder.currency,
                            ),
                          ],
                        ].map(([label, value]) => (
                          <div key={label} className="border border-border p-4">
                            <p className="editorial-label">{label}</p>
                            <p className="mt-3 text-lg">{value}</p>
                          </div>
                        ))}
                      </div>

                      <div className="grid gap-3">
                        {selectedOrder.items.map((item) => (
                          <div
                            key={item.id}
                            className="border border-border p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="editorial-label">
                                  {item.kitchen.name}
                                </p>
                                <p className="mt-1 text-lg">
                                  {item.menuItemName}
                                </p>
                              </div>
                              <Badge variant={getStatusVariant(item.status)}>
                                {item.status}
                              </Badge>
                            </div>
                            <p className="mt-3 text-sm text-muted-foreground">
                              {item.quantity} ×{" "}
                              {formatCurrency(
                                item.unitPriceMinor,
                                selectedOrder.currency,
                              )}{" "}
                              ={" "}
                              {formatCurrency(
                                item.lineTotalMinor,
                                selectedOrder.currency,
                              )}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="grid gap-3">
                        {selectedOrder.statusHistory.map((entry) => (
                          <div
                            key={entry.id}
                            className="border border-border p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <Badge variant={getStatusVariant(entry.status)}>
                                {entry.status}
                              </Badge>
                              <p className="text-xs text-muted-foreground">
                                {formatDateTime(entry.createdAt)}
                              </p>
                            </div>
                            <p className="mt-3 text-sm text-muted-foreground">
                              {entry.note || "No note added."}
                            </p>
                            <p className="mt-2 text-xs text-muted-foreground">
                              {entry.changedByUser
                                ? `Changed by ${entry.changedByUser.displayName}`
                                : "System generated"}
                            </p>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="border border-dashed border-border p-6 text-sm text-muted-foreground">
                      Select an order from the list to inspect items, totals,
                      guest details, and status history.
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>
          </div>
        ) : (
          <Card className="px-6 py-8">
            <CardHeader>
              <CardTitle>Select a branch</CardTitle>
              <CardDescription>
                Choose a branch to load kitchens, menu controls, and orders.
              </CardDescription>
            </CardHeader>
          </Card>
        )}
      </section>
    </main>
  );
}
