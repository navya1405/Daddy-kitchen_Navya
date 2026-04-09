"use client";

import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
} from "react";
import { Clock3, LogOut, RefreshCw, Store } from "lucide-react";

import type { AppRuntimeConfig } from "@repo/config";
import type { OrderStatus } from "@repo/shared";

import {
  createKdsSession,
  getKdsBranches,
  getKdsQueue,
  updateKdsOrderItemStatus,
  type KdsBranch,
  type KdsQueue,
  type KdsQueueItem,
  type KdsSession,
} from "@/lib/kds-api";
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
const pollIntervalMs = 15_000;
const clockIntervalMs = 30_000;

type KdsDashboardProps = {
  runtime: Pick<AppRuntimeConfig, "publicApiUrl" | "apiBasePath" | "market">;
};

function getStatusVariant(status: OrderStatus) {
  if (status === "ready" || status === "completed") {
    return "default";
  }

  if (status === "preparing") {
    return "outline";
  }

  return "secondary";
}

function formatDateTime(value: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatElapsedTime(value: string, now: number) {
  const diffMinutes = Math.max(
    0,
    Math.floor((now - new Date(value).getTime()) / 60_000),
  );

  if (diffMinutes < 1) {
    return "Just now";
  }

  if (diffMinutes < 60) {
    return `${diffMinutes} min`;
  }

  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;
  return minutes === 0 ? `${hours} hr` : `${hours} hr ${minutes} min`;
}

function getNextStatuses(
  status: OrderStatus,
): Array<Extract<OrderStatus, "preparing" | "ready" | "completed">> {
  if (status === "placed") {
    return ["preparing"];
  }

  if (status === "preparing") {
    return ["ready"];
  }

  if (status === "ready") {
    return ["completed"];
  }

  return [];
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

export function KdsDashboard({ runtime }: KdsDashboardProps) {
  const [branches, setBranches] = useState<KdsBranch[]>([]);
  const [session, setSession] = useState<KdsSession | null>(null);
  const [queue, setQueue] = useState<KdsQueue | null>(null);
  const [isBooting, setIsBooting] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [form, setForm] = useState({
    branchCode: "",
    pin: "",
  });

  const activeOrderCount = queue?.orders.length ?? 0;
  const activeItemCount = useMemo(
    () =>
      queue?.orders.reduce((count, order) => count + order.itemCount, 0) ?? 0,
    [queue],
  );

  async function loadBranches() {
    const nextBranches = await getKdsBranches(runtime);
    setBranches(nextBranches);
    setForm((current) => ({
      ...current,
      branchCode: nextBranches.some(
        (branch) => branch.code === current.branchCode,
      )
        ? current.branchCode
        : (nextBranches[0]?.code ?? ""),
    }));
  }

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
      setIsBooting(true);
      setError(null);

      try {
        await loadBranches();

        const storedSession = window.localStorage.getItem(sessionStorageKey);
        if (!storedSession) {
          return;
        }

        const parsed = JSON.parse(storedSession) as KdsSession;
        if (isCancelled) {
          return;
        }

        setSession(parsed);
        await refreshQueue(parsed);
      } catch (bootError) {
        if (!isCancelled) {
          window.localStorage.removeItem(sessionStorageKey);
          setSession(null);
          setQueue(null);
          setError(
            bootError instanceof Error
              ? bootError.message
              : "Unable to restore the KDS session.",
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
  }, []);

  useEffect(() => {
    if (!session) {
      return;
    }

    const interval = window.setInterval(() => {
      void refreshQueue();
    }, pollIntervalMs);

    return () => {
      window.clearInterval(interval);
    };
  }, [session]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, clockIntervalMs);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setError(null);
    setMessage(null);

    try {
      const nextSession = await createKdsSession(runtime, form);
      window.localStorage.setItem(
        sessionStorageKey,
        JSON.stringify(nextSession),
      );
      setSession(nextSession);
      await refreshQueue(nextSession);
      setMessage(`Queue unlocked for ${nextSession.branch.name}.`);
      setForm((current) => ({
        ...current,
        pin: "",
      }));
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Unable to start the KDS session.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  function handleLogout() {
    window.localStorage.removeItem(sessionStorageKey);
    setSession(null);
    setQueue(null);
    setMessage("KDS session cleared.");
    setError(null);
  }

  async function handleRefresh() {
    if (!session) {
      return;
    }

    setIsBusy(true);
    setError(null);

    try {
      await refreshQueue();
      setMessage("Queue refreshed.");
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

  async function handleItemStatusUpdate(
    item: KdsQueueItem,
    status: Extract<OrderStatus, "preparing" | "ready" | "completed">,
  ) {
    if (!session) {
      return;
    }

    setIsBusy(true);
    setError(null);
    setMessage(null);

    try {
      await updateKdsOrderItemStatus(runtime, session.accessToken, item.id, {
        status,
        note: `KDS moved ${item.menuItemName} to ${status}.`,
      });
      await refreshQueue();
      setMessage(`${item.menuItemName} moved to ${status}.`);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Unable to update item status.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  if (isBooting) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[110rem] px-5 py-6 md:px-8 md:py-8 lg:px-12">
        <Card className="warm-panel mx-auto w-full max-w-3xl px-8 py-10">
          <CardHeader>
            <Badge>KDS</Badge>
            <CardTitle>Loading queue access</CardTitle>
            <CardDescription>
              Restoring branch context and active station session.
            </CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[110rem] px-5 py-5 md:px-8 md:py-8 lg:px-12">
        <section className="grid w-full gap-0 border border-border lg:grid-cols-[0.9fr_1.1fr]">
          <div className="editorial-strip flex flex-col justify-between gap-8 p-6 md:p-10 lg:p-14">
            <div className="grid gap-3">
              <div className="flex flex-wrap gap-2">
                <Badge>KDS</Badge>
                <Badge variant="secondary">{runtime.market.market}</Badge>
                <Badge variant="outline">PIN protected</Badge>
              </div>
              <p className="editorial-label">Phase 6</p>
              <p className="text-3xl leading-tight md:text-4xl">
                Branch-specific queue access for kitchen crews, with a live
                order surface grouped by kitchen.
              </p>
            </div>
            <div className="grid gap-0 border-t border-t-border">
              {[
                "Branch selection scoped to the active market",
                "Simple server-side branch PIN validation",
                "Operational queue with item-level status control",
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
                Kitchen queue entry
              </CardTitle>
              <CardDescription>
                Choose the branch, enter the 4-digit branch PIN, and unlock the
                active queue for that station.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="grid gap-6" onSubmit={handleLogin}>
                <div className="grid gap-5">
                  <label className="grid gap-2">
                    <FieldLabel
                      label="Branch"
                      helper="Only active branches from the current market deployment are listed."
                    />
                    <SelectInput
                      value={form.branchCode}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          branchCode: event.target.value,
                        }))
                      }
                    >
                      {branches.map((branch) => (
                        <option key={branch.id} value={branch.code}>
                          {branch.name} ({branch.code})
                        </option>
                      ))}
                    </SelectInput>
                  </label>

                  <label className="grid gap-2">
                    <FieldLabel
                      label="Branch PIN"
                      helper="Seeded demo branches use a predictable four-digit PIN pattern."
                    />
                    <TextInput
                      inputMode="numeric"
                      maxLength={4}
                      pattern="\d{4}"
                      placeholder="1111"
                      value={form.pin}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          pin: event.target.value
                            .replace(/\D/g, "")
                            .slice(0, 4),
                        }))
                      }
                    />
                  </label>
                </div>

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

                <div className="flex flex-wrap gap-3">
                  <Button
                    type="submit"
                    disabled={
                      isBusy || !form.branchCode || form.pin.length !== 4
                    }
                  >
                    Unlock queue
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[110rem] flex-col gap-5 px-5 py-5 md:px-8 md:py-8 lg:px-12">
      <section className="grid gap-5 xl:grid-cols-[0.42fr_1fr]">
        <Card className="warm-panel px-6 py-6 md:px-8">
          <CardHeader className="gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>KDS</Badge>
              <Badge variant="secondary">{runtime.market.market}</Badge>
              <Badge variant="outline">{session.branch.code}</Badge>
            </div>
            <CardTitle className="text-4xl leading-[0.95] md:text-5xl">
              {session.branch.name}
            </CardTitle>
            <CardDescription>
              Live branch queue with item-by-item progression from placed to
              completed.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-1">
              {[
                ["Active orders", String(activeOrderCount)],
                ["Open items", String(activeItemCount)],
                [
                  "Last sync",
                  queue?.generatedAt
                    ? formatDateTime(queue.generatedAt, runtime.market.locale)
                    : "Not synced yet",
                ],
              ].map(([label, value]) => (
                <div key={label} className="border border-border p-4">
                  <p className="editorial-label">{label}</p>
                  <p className="mt-2 text-2xl">{value}</p>
                </div>
              ))}
            </div>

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

            <div className="flex flex-wrap gap-3">
              <Button onClick={() => void handleRefresh()} disabled={isBusy}>
                <RefreshCw className="size-4" />
                Refresh queue
              </Button>
              <Button
                variant="outline"
                onClick={handleLogout}
                disabled={isBusy}
              >
                <LogOut className="size-4" />
                Clear session
              </Button>
            </div>
          </CardContent>
        </Card>

        <section className="grid gap-4">
          {queue?.orders.length ? (
            queue.orders.map((order) => (
              <Card key={order.id} className="px-5 py-5">
                <CardHeader className="gap-4 border-b border-border px-0 pb-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="grid gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={getStatusVariant(order.status)}>
                          {order.status}
                        </Badge>
                        <p className="editorial-label">{order.orderNumber}</p>
                      </div>
                      <CardTitle className="text-3xl">
                        {order.guestName}
                      </CardTitle>
                    </div>
                    <div className="grid gap-2 text-right text-sm text-muted-foreground">
                      <div className="flex items-center justify-end gap-2">
                        <Clock3 className="size-4" />
                        <span>{formatElapsedTime(order.createdAt, now)}</span>
                      </div>
                      <span>
                        Created{" "}
                        {formatDateTime(order.createdAt, runtime.market.locale)}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">{order.itemCount} items</Badge>
                    <Badge variant="outline">
                      {order.kitchens.length} kitchens
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="grid gap-4 px-0 pt-5">
                  {order.kitchens.map((kitchen) => (
                    <div
                      key={kitchen.id}
                      className="grid gap-4 border border-border bg-surface-low p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <Store className="size-4 text-muted-foreground" />
                          <div>
                            <p className="editorial-label">Kitchen</p>
                            <p className="text-lg">{kitchen.name}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant={getStatusVariant(kitchen.status)}>
                            {kitchen.status}
                          </Badge>
                          <Badge variant="secondary">
                            {kitchen.itemCount} portions
                          </Badge>
                        </div>
                      </div>

                      <div className="grid gap-3">
                        {kitchen.items.map((item) => (
                          <div
                            key={item.id}
                            className="grid gap-3 border border-border bg-background p-4 lg:grid-cols-[1fr_auto]"
                          >
                            <div className="grid gap-2">
                              <div className="flex flex-wrap items-center gap-3">
                                <p className="text-lg">{item.menuItemName}</p>
                                <Badge variant="outline">
                                  Qty {item.quantity}
                                </Badge>
                                <Badge variant={getStatusVariant(item.status)}>
                                  {item.status}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                Entered queue{" "}
                                {formatDateTime(
                                  item.createdAt,
                                  runtime.market.locale,
                                )}
                              </p>
                            </div>

                            <div className="flex flex-wrap gap-2 lg:justify-end">
                              {getNextStatuses(item.status).map((status) => (
                                <Button
                                  key={status}
                                  variant={
                                    status === "completed"
                                      ? "default"
                                      : "outline"
                                  }
                                  onClick={() =>
                                    void handleItemStatusUpdate(item, status)
                                  }
                                  disabled={isBusy}
                                >
                                  Mark {status}
                                </Button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))
          ) : (
            <Card className="px-6 py-8">
              <CardHeader>
                <CardTitle>No active work</CardTitle>
                <CardDescription>
                  Completed items drop out of the live queue. New orders will
                  appear here as soon as they are placed for this branch.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </section>
      </section>
    </main>
  );
}
