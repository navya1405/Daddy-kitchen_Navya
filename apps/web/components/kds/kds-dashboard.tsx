"use client";

import { Clock3, LayoutPanelTop, LogOut, RefreshCw, Store } from "lucide-react";
import {
  useEffect,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
} from "react";

import type { AppRuntimeConfig } from "@repo/config";
import type { OrderStatus } from "@repo/shared";

import { fetchActiveOutlets } from "@/lib/public-api";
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

const sessionStorageKey = "dk-kds-session";

type KdsDashboardProps = {
  runtime: Pick<AppRuntimeConfig, "publicApiUrl" | "apiBasePath" | "market">;
};

type KdsOutlet = {
  id: string;
  code: string;
  name: string;
  city?: string;
  address?: string;
};

type KdsSession = {
  accessToken: string;
  tokenType: string;
  outlet: {
    id: string;
    code: string;
    name: string;
  };
};

type KdsQueueKitchen = {
  id: string;
  name: string;
  status: OrderStatus;
  itemCount: number;
};

type KdsQueueOrder = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  guestName: string;
  createdAt: string;
  updatedAt: string;
  itemCount: number;
  kitchens: KdsQueueKitchen[];
};

type KdsQueue = {
  outlet: {
    id: string;
    code: string;
    name: string;
  };
  generatedAt: string;
  orders: KdsQueueOrder[];
};

function createMockToken(outletCode: string) {
  return `mock-kds:${outletCode}`;
}

async function getKdsOutlets(
  runtime: KdsDashboardProps["runtime"],
): Promise<KdsOutlet[]> {
  const outlets = await fetchActiveOutlets(runtime);

  return outlets.map((outlet) => ({
    id: outlet.id,
    code: outlet.code,
    name: outlet.name,
    city: outlet.city ?? undefined,
    address: outlet.address ?? undefined,
  }));
}

async function createKdsSession(
  runtime: KdsDashboardProps["runtime"],
  input: { outletCode: string; pin: string },
) {
  const outlets = await getKdsOutlets(runtime);
  const outlet = outlets.find((entry) => entry.code === input.outletCode);

  if (!outlet) {
    throw new Error("Outlet not found.");
  }

  if (input.pin.trim().length < 4) {
    throw new Error("Enter a valid outlet PIN.");
  }

  return {
    accessToken: createMockToken(outlet.code),
    tokenType: "Bearer",
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name,
    },
  } satisfies KdsSession;
}

async function getKdsQueue(
  runtime: KdsDashboardProps["runtime"],
  token: string,
) {
  const outletCode = token.replace("mock-kds:", "");
  const outlets = await getKdsOutlets(runtime);
  const outlet = outlets.find((entry) => entry.code === outletCode);

  if (!outlet) {
    throw new Error("Unable to restore the KDS shell.");
  }

  return {
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name,
    },
    generatedAt: new Date().toISOString(),
    orders: [
      {
        id: `${outlet.code}-order-1`,
        orderNumber: `DK-${outlet.code.toUpperCase()}-A1`,
        status: "placed",
        guestName: "Guest 01",
        createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
        updatedAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
        itemCount: 3,
        kitchens: [
          {
            id: `${outlet.code}-bites`,
            name: "Bites Kitchen",
            status: "placed",
            itemCount: 2,
          },
          {
            id: `${outlet.code}-bowls`,
            name: "Bowls Kitchen",
            status: "preparing",
            itemCount: 1,
          },
        ],
      },
      {
        id: `${outlet.code}-order-2`,
        orderNumber: `DK-${outlet.code.toUpperCase()}-B2`,
        status: "preparing",
        guestName: "Guest 02",
        createdAt: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
        updatedAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
        itemCount: 4,
        kitchens: [
          {
            id: `${outlet.code}-indian`,
            name: "Indian Kitchen",
            status: "preparing",
            itemCount: 4,
          },
        ],
      },
      {
        id: `${outlet.code}-order-3`,
        orderNumber: `DK-${outlet.code.toUpperCase()}-C3`,
        status: "ready",
        guestName: "Guest 03",
        createdAt: new Date(Date.now() - 1000 * 60 * 31).toISOString(),
        updatedAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
        itemCount: 2,
        kitchens: [
          {
            id: `${outlet.code}-bites`,
            name: "Bites Kitchen",
            status: "ready",
            itemCount: 2,
          },
        ],
      },
    ],
  } satisfies KdsQueue;
}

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

function SelectInput(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        "h-12 w-full border border-input bg-background px-3 text-sm outline-none transition-colors focus:border-outline-strong",
        props.className,
      )}
    />
  );
}

function getDemoPin(outletCode: string) {
  const lastChar = outletCode.at(-1);
  return lastChar ? lastChar.repeat(4) : "1111";
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function KdsDashboard({ runtime }: KdsDashboardProps) {
  const [outlets, setOutlets] = useState<KdsOutlet[]>([]);
  const [session, setSession] = useState<KdsSession | null>(null);
  const [queue, setQueue] = useState<KdsQueue | null>(null);
  const [isBooting, setIsBooting] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState({
    outletCode: "",
    pin: "",
  });

  const activeOrderCount = queue?.orders.length ?? 0;
  const activeItemCount =
    queue?.orders.reduce((count, order) => count + order.itemCount, 0) ?? 0;

  async function refreshQueue(activeSession = session) {
    if (!activeSession) {
      return;
    }

    const nextQueue = await getKdsQueue(runtime, activeSession.accessToken);
    setQueue(nextQueue);
  }

  useEffect(() => {
    let isCancelled = false;

    async function boot() {
      try {
        const nextOutlets = await getKdsOutlets(runtime);

        if (!isCancelled) {
          setOutlets(nextOutlets);
          setForm((current) => ({
            ...current,
            outletCode: nextOutlets.some(
              (outlet) => outlet.code === current.outletCode,
            )
              ? current.outletCode
              : (nextOutlets[0]?.code ?? ""),
          }));
        }

        const storedSession = window.localStorage.getItem(sessionStorageKey);
        if (!storedSession) {
          return;
        }

        const parsed = JSON.parse(storedSession) as KdsSession;
        const nextQueue = await getKdsQueue(runtime, parsed.accessToken);

        if (isCancelled) {
          return;
        }

        setSession(parsed);
        setQueue(nextQueue);
      } catch (bootError) {
        if (!isCancelled) {
          window.localStorage.removeItem(sessionStorageKey);
          setSession(null);
          setQueue(null);
          setError(
            bootError instanceof Error
              ? bootError.message
              : "Unable to restore the KDS shell.",
          );
        }
      } finally {
        if (!isCancelled) {
          setIsBooting(false);
        }
      }
    }

    void boot();

    return () => {
      isCancelled = true;
    };
  }, [runtime]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setError(null);
    setMessage(null);

    try {
      const nextSession = await createKdsSession(runtime, form);
      const nextQueue = await getKdsQueue(runtime, nextSession.accessToken);

      window.localStorage.setItem(
        sessionStorageKey,
        JSON.stringify(nextSession),
      );
      setSession(nextSession);
      setQueue(nextQueue);
      setMessage("Kitchen shell opened for the selected outlet.");
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Unable to open the KDS shell.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  async function handleRefresh() {
    setIsBusy(true);
    setError(null);
    setMessage(null);

    try {
      await refreshQueue();
      setMessage("Queue snapshot refreshed.");
    } catch (refreshError) {
      setError(
        refreshError instanceof Error
          ? refreshError.message
          : "Unable to refresh the queue.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  function handleLogout() {
    window.localStorage.removeItem(sessionStorageKey);
    setSession(null);
    setQueue(null);
    setMessage(null);
    setError(null);
  }

  if (isBooting) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[110rem] px-5 py-6 md:px-8 md:py-8 lg:px-12">
        <Card className="warm-panel mx-auto w-full max-w-3xl px-8 py-10">
          <CardHeader>
            <Badge>KDS</Badge>
            <CardTitle>Loading kitchen shell</CardTitle>
            <CardDescription>
              Restoring outlet-scoped queue access for the active market.
            </CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[110rem] px-5 py-5 md:px-8 md:py-8 lg:px-12">
        <section className="grid w-full gap-0 border border-border lg:grid-cols-[0.92fr_1.08fr]">
          <div className="editorial-strip flex flex-col justify-between gap-8 p-6 md:p-10 lg:p-14">
            <div className="grid gap-4">
              <div className="flex flex-wrap gap-2">
                <Badge>KDS</Badge>
                <Badge variant="secondary">{runtime.market.market}</Badge>
                <Badge variant="secondary">Demo shell</Badge>
                <Badge variant="outline">PIN access</Badge>
              </div>
              <div className="grid gap-3">
                <p className="editorial-label">Phase 2</p>
                <p className="text-3xl leading-tight md:text-4xl">
                  Keep outlet sign-in working, but strip the kitchen display
                  down to a shell that frontend can reshape later.
                </p>
                <p className="max-w-2xl text-sm leading-7 text-muted-foreground">
                  This KDS route now focuses on outlet selection, seeded PIN
                  access, and a small queue snapshot. The large prototype queue
                  surface is no longer in the way.
                </p>
              </div>
            </div>

            <div className="grid gap-0 border-t border-t-border">
              {[
                "Market-aware outlet list",
                "Seeded four-digit PIN login",
                "Lightweight shell after session restore",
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
                Kitchen sign in
              </CardTitle>
              <CardDescription>
                Choose an outlet in the current market and unlock the shell with
                the seeded 4-digit PIN.
              </CardDescription>
            </CardHeader>

            <CardContent className="grid gap-6">
              <div className="grid gap-3 border border-border bg-surface-high px-4 py-4">
                <p className="editorial-label">Demo outlet PINs</p>
                <div className="grid gap-2 text-sm text-muted-foreground">
                  {outlets.length === 0 ? (
                    <p>No active outlets are available for this market yet.</p>
                  ) : (
                    outlets.map((outlet) => (
                      <div
                        key={outlet.id}
                        className="flex items-center justify-between gap-3"
                      >
                        <span>{outlet.code}</span>
                        <span className="font-medium text-foreground">
                          {getDemoPin(outlet.code)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <form className="grid gap-5" onSubmit={handleLogin}>
                <label className="grid gap-2 text-sm">
                  <span className="editorial-label">Outlet</span>
                  <SelectInput
                    value={form.outletCode}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        outletCode: event.target.value,
                      }))
                    }
                  >
                    {outlets.map((outlet) => (
                      <option key={outlet.id} value={outlet.code}>
                        {outlet.name} ({outlet.code})
                      </option>
                    ))}
                  </SelectInput>
                </label>

                <label className="grid gap-2 text-sm">
                  <span className="editorial-label">PIN</span>
                  <TextInput
                    inputMode="numeric"
                    maxLength={4}
                    pattern="\d{4}"
                    placeholder="1111"
                    value={form.pin}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        pin: event.target.value.replace(/\D/g, "").slice(0, 4),
                      }))
                    }
                  />
                </label>

                {error ? (
                  <div className="border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    {error}
                  </div>
                ) : null}

                {message ? (
                  <div className="border border-border bg-surface-high px-4 py-3 text-sm">
                    {message}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    disabled={isBusy || outlets.length === 0}
                    type="submit"
                  >
                    {isBusy ? "Opening shell" : "Open kitchen shell"}
                  </Button>
                  <Badge variant="secondary">
                    Market: {runtime.market.market}
                  </Badge>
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
            <Badge>{session.outlet.code}</Badge>
            <Badge variant="secondary">{runtime.market.market}</Badge>
            <Badge variant="secondary">Demo shell</Badge>
            <Badge variant="outline">KDS shell</Badge>
          </div>
          <div className="grid gap-3">
            <p className="editorial-label">Kitchen display</p>
            <h1 className="text-4xl leading-[0.92] sm:text-5xl md:text-6xl">
              {session.outlet.name}
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
              The live queue prototype has been reduced to a small operational
              shell. Frontend work can now rebuild columns, ticket views, and
              actions from a much cleaner route.
            </p>
          </div>
        </div>

        <Card className="warm-panel px-5 py-5">
          <CardHeader className="gap-3 border-b border-b-border pb-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="editorial-label">Queue snapshot</p>
                <CardTitle className="text-2xl">Current shell state</CardTitle>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={isBusy}
                  onClick={() => void handleRefresh()}
                  size="sm"
                  variant="outline"
                >
                  <RefreshCw className="size-4" />
                  Refresh
                </Button>
                <Button onClick={handleLogout} size="sm" variant="outline">
                  <LogOut className="size-4" />
                  Sign out
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-0 px-0 py-0">
            {[
              ["Outlet", session.outlet.name],
              ["Open orders", String(activeOrderCount)],
              ["Queued items", String(activeItemCount)],
              [
                "Last snapshot",
                queue?.generatedAt
                  ? formatDateTime(queue.generatedAt)
                  : "Not loaded",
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

      {error ? (
        <div className="border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {message ? (
        <div className="border border-border bg-surface-high px-4 py-3 text-sm">
          {message}
        </div>
      ) : null}

      <section className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="home-shell px-6 py-6 md:px-8 md:py-8">
          <CardHeader className="gap-3 px-0 pb-0">
            <div className="flex items-center gap-3">
              <Store className="size-5 text-muted-foreground" />
              <div>
                <p className="editorial-label">Live context</p>
                <CardTitle className="text-3xl leading-[0.95] sm:text-4xl">
                  Keep outlet routing visible
                </CardTitle>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 px-0 pt-5">
            <div className="border border-border bg-card px-4 py-4">
              <p className="editorial-label">Session outlet</p>
              <p className="mt-2 text-lg font-medium">{session.outlet.code}</p>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                The shell stays pinned to one outlet, which keeps future kitchen
                views aligned with the backend session contract.
              </p>
            </div>
            <div className="border border-border bg-card px-4 py-4">
              <p className="editorial-label">Queue health</p>
              <p className="mt-2 text-lg font-medium">
                {activeOrderCount} active orders
              </p>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                A small snapshot remains available so frontend work can keep a
                real operational signal on the page.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="home-shell px-6 py-6 md:px-8 md:py-8">
          <CardHeader className="gap-3 px-0 pb-0">
            <div className="flex items-center gap-3">
              <LayoutPanelTop className="size-5 text-muted-foreground" />
              <div>
                <p className="editorial-label">Next screens</p>
                <CardTitle className="text-3xl leading-[0.95] sm:text-4xl">
                  Rebuild the KDS UI here
                </CardTitle>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 px-0 pt-5">
            {[
              {
                title: "Queue columns",
                description:
                  "Future layout for placed, preparing, and ready items without keeping the old prototype grid.",
              },
              {
                title: "Ticket detail drawer",
                description:
                  "Reserved space for modifiers, notes, and item-level actions per order.",
              },
              {
                title: "Station controls",
                description:
                  "Placeholder for filters, kitchen lanes, and shift-specific actions.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="border border-border bg-card px-4 py-4"
              >
                <p className="editorial-label">Placeholder</p>
                <p className="mt-2 text-lg font-medium">{item.title}</p>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  {item.description}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card size="sm" className="px-5 py-5">
          <CardHeader className="gap-2 px-0 pb-0">
            <Clock3 className="size-5 text-muted-foreground" />
            <CardTitle>Queue signal kept</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pt-3 text-sm leading-7 text-muted-foreground">
            The shell still fetches a lightweight queue snapshot so KDS screens
            can be designed against live outlet data.
          </CardContent>
        </Card>

        <Card size="sm" className="px-5 py-5">
          <CardHeader className="gap-2 px-0 pb-0">
            <Store className="size-5 text-muted-foreground" />
            <CardTitle>Route area preserved</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pt-3 text-sm leading-7 text-muted-foreground">
            `/kds` remains the stable entry point for outlet-specific kitchen
            display work.
          </CardContent>
        </Card>

        <Card size="sm" className="px-5 py-5">
          <CardHeader className="gap-2 px-0 pb-0">
            <LayoutPanelTop className="size-5 text-muted-foreground" />
            <CardTitle>Prototype UI removed</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pt-3 text-sm leading-7 text-muted-foreground">
            The old queue board and item status controls are out of the way so
            the next frontend pass can define them cleanly.
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
