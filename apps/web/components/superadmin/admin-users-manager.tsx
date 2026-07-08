"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useDeferredValue, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  Plus,
  PencilLine,
  Search,
  Shield,
  ShieldOff,
  UserCog,
} from "lucide-react";

import {
  SuperAdminCreateAdminUserSchema,
  SuperAdminUpdateAdminUserSchema,
  type Market,
  type OutletDto,
  type SuperAdminAdminUserDto,
  type SuperAdminAdminUserRole,
  type SuperAdminCreateAdminUserInput,
  type SuperAdminUpdateAdminUserInput,
} from "@repo/shared";

import { useSuperAdminOutlets } from "@/hooks/superadmin/outlets/use-outlets";
import {
  useCreateAdminUser,
  useDeactivateAdminUser,
  useSuperAdminAdminUsers,
  useUpdateAdminUser,
} from "@/hooks/superadmin/admin-users/use-admin-users";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { getErrorMessage } from "@/lib/error";
import { cn } from "@/lib/utils";

type AdminUsersManagerProps = {
  market: Market;
};

// Sentinel for "no single outlet" in the Select (Radix forbids empty values).
const NO_OUTLET = "__none__";

const ROLE_LABELS: Record<SuperAdminAdminUserRole, string> = {
  outlet_admin: "Restaurant Manager",
  kitchen_staff: "Kitchen Manager",
  reports_viewer: "Reports Viewer",
};

function roleLabel(role: SuperAdminAdminUserRole) {
  return ROLE_LABELS[role] ?? role;
}

const superadminDialogContentClassName =
  "theme-superadmin w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] gap-0 overflow-hidden rounded-[24px] border border-sidebar-border/20 bg-card p-0 text-card-foreground shadow-[0_32px_90px_rgba(31,31,31,0.28)] ring-1 ring-sidebar-border/12 sm:rounded-[28px] sm:max-w-2xl max-h-[calc(100vh-1rem)]";

const superadminDialogHeaderClassName =
  "relative gap-1 border-b border-border/80 bg-linear-to-r from-secondary via-surface-cool to-card px-4 py-5 sm:px-6 sm:py-6";

const superadminDialogBodyClassName =
  "flex max-h-[calc(100vh-9rem)] flex-col gap-4 overflow-y-auto bg-card px-4 py-5 sm:px-6 sm:py-6";

const superadminPrimaryButtonClassName =
  "h-11 rounded-xl bg-primary text-primary-foreground shadow-none hover:bg-accent";

const superadminDialogCloseButtonClassName =
  "absolute right-4 top-4 size-9 rounded-full border border-sidebar-border/20 bg-white text-muted-foreground hover:bg-secondary hover:text-foreground";

const inputClassName =
  "h-10 rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20";

const selectTriggerClassName =
  "h-10 w-full rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20";

const selectContentClassName =
  "theme-superadmin border border-sidebar-border/25 bg-card shadow-[0_18px_48px_rgba(31,31,31,0.18)] ring-1 ring-sidebar-border/10";

export function AdminUsersManager({ market }: AdminUsersManagerProps) {
  const adminUsersQuery = useSuperAdminAdminUsers(market);
  const outletsQuery = useSuperAdminOutlets(market);
  const deactivateMutation = useDeactivateAdminUser(market);

  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | SuperAdminAdminUserRole>(
    "all",
  );
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const deferredQuery = useDeferredValue(query);

  const adminUsers = adminUsersQuery.data ?? [];
  const outlets = outletsQuery.data ?? [];

  const filtered = [...adminUsers]
    .sort((left, right) => left.name.localeCompare(right.name))
    .filter((user) => {
      const normalizedQuery = deferredQuery.trim().toLowerCase();
      const matchesQuery =
        normalizedQuery.length === 0 ||
        user.name.toLowerCase().includes(normalizedQuery) ||
        user.email.toLowerCase().includes(normalizedQuery) ||
        user.outletName?.toLowerCase().includes(normalizedQuery);

      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? user.isActive : !user.isActive);

      return matchesQuery && matchesRole && matchesStatus;
    });

  const activeCount = adminUsers.filter((user) => user.isActive).length;
  const restaurantManagers = adminUsers.filter(
    (user) => user.role === "outlet_admin",
  ).length;
  const reportsViewers = adminUsers.filter(
    (user) => user.role === "reports_viewer",
  ).length;

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <h2 className="text-xl font-bold text-foreground sm:text-2xl">
            Admin User Management
          </h2>
          <p className="mt-1 text-[0.8125rem] text-muted-foreground">
            Add, edit, and deactivate portal users across every outlet in the{" "}
            {market} market. Deactivating a user revokes their portal access
            immediately.
          </p>
        </div>
        <CreateAdminUserDialog market={market} outlets={outlets} />
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Admin Users"
          value={String(adminUsers.length)}
          hint={`${market} market`}
          accent="primary"
        />
        <MetricCard
          label="Active"
          value={String(activeCount)}
          hint={`${adminUsers.length - activeCount} deactivated`}
        />
        <MetricCard
          label="Restaurant Managers"
          value={String(restaurantManagers)}
          hint="outlet_admin role"
        />
        <MetricCard
          label="Reports Viewers"
          value={String(reportsViewers)}
          hint="read-only access"
        />
      </section>

      <Card className="overflow-hidden border-border/80 shadow-md">
        <CardHeader className="gap-4 border-b border-border/70 bg-card px-6 py-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>All Admin Users</CardTitle>
              <CardDescription>
                Search by name, email, or outlet. Edit role and outlet, or
                revoke access from the quick actions.
              </CardDescription>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
              <div className="relative w-full sm:min-w-64 sm:flex-1 lg:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search admin users"
                  className="pl-9"
                />
              </div>
              <Select
                value={roleFilter}
                onValueChange={(value: "all" | SuperAdminAdminUserRole) =>
                  setRoleFilter(value)
                }
              >
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="Filter role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All roles</SelectItem>
                  <SelectItem value="outlet_admin">
                    Restaurant Manager
                  </SelectItem>
                  <SelectItem value="kitchen_staff">Kitchen Manager</SelectItem>
                  <SelectItem value="reports_viewer">Reports Viewer</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={statusFilter}
                onValueChange={(value: "all" | "active" | "inactive") =>
                  setStatusFilter(value)
                }
              >
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Filter status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="active">Active only</SelectItem>
                  <SelectItem value="inactive">Inactive only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {adminUsersQuery.isLoading ? (
            <AdminUsersTableShimmer />
          ) : adminUsersQuery.isError ? (
            <div className="p-6">
              <PageStatusPanel
                title="Couldn't load admin users"
                description={
                  adminUsersQuery.error instanceof Error
                    ? adminUsersQuery.error.message
                    : "We couldn't reach the API for admin user management."
                }
                actions={
                  <Button
                    variant="outline"
                    onClick={() => {
                      void adminUsersQuery.refetch();
                    }}
                  >
                    Try again
                  </Button>
                }
              />
            </div>
          ) : !adminUsers.length ? (
            <EmptyPanel
              title="No admin users yet"
              description="Add the first admin user for this market to grant portal access."
            />
          ) : !filtered.length ? (
            <EmptyPanel
              title="No admin users match the current filters"
              description="Adjust the search, role, or status filter to see more users."
            />
          ) : (
            <>
              <div className="grid gap-3 p-4 lg:hidden">
                {filtered.map((user, index) => (
                  <MobileAdminUserCard
                    key={user.id}
                    deactivateMutation={deactivateMutation}
                    index={index}
                    market={market}
                    outlets={outlets}
                    user={user}
                  />
                ))}
              </div>
              <div className="hidden lg:block">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-surface-warm/70 hover:bg-surface-warm/70">
                      <TableHead className="px-6 py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                        User
                      </TableHead>
                      <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Role
                      </TableHead>
                      <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Assigned Outlet
                      </TableHead>
                      <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Status
                      </TableHead>
                      <TableHead className="px-6 py-3 text-right text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((user, index) => (
                      <TableRow
                        key={user.id}
                        className={cn(
                          "border-border/70",
                          index % 2 === 0 ? "bg-card" : "bg-surface-cool/45",
                        )}
                      >
                        <TableCell className="px-6 py-4">
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                              <UserCog className="size-4" />
                            </div>
                            <div className="min-w-0 space-y-1">
                              <p className="truncate text-[0.8125rem] font-semibold text-foreground">
                                {user.name}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {user.email}
                                {user.emailVerified ? "" : " · unverified"}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <RoleBadge role={user.role} />
                        </TableCell>
                        <TableCell className="py-4 text-[0.8125rem] text-foreground">
                          {user.outletName ?? (
                            <span className="text-muted-foreground">
                              All outlets
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="py-4">
                          <StatusBadge isActive={user.isActive} />
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <div className="flex flex-wrap justify-end gap-2">
                            <EditAdminUserDialog
                              market={market}
                              outlets={outlets}
                              user={user}
                            />
                            <Button
                              variant="destructive"
                              size="icon-sm"
                              title={`Deactivate ${user.name}`}
                              disabled={
                                !user.isActive || deactivateMutation.isPending
                              }
                              onClick={() => {
                                if (
                                  confirm(
                                    `Revoke portal access for ${user.name}?`,
                                  )
                                ) {
                                  deactivateMutation.mutate(user.id, {
                                    onError: (error) => {
                                      toast.error(
                                        getErrorMessage(
                                          error,
                                          "Could not deactivate admin user.",
                                        ),
                                      );
                                    },
                                  });
                                }
                              }}
                            >
                              <ShieldOff />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AdminUsersTableShimmer() {
  return (
    <div aria-hidden>
      <div className="grid gap-3 p-4 lg:hidden">
        {Array.from({ length: 3 }, (_, index) => (
          <article
            key={index}
            className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <Shimmer className="size-10 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1 space-y-2">
                <Shimmer className="h-4 w-36" />
                <Shimmer className="h-3 w-48" />
                <div className="flex gap-2">
                  <Shimmer className="h-5 w-24 rounded-full" />
                  <Shimmer className="h-5 w-16 rounded-full" />
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="hidden lg:block">
        <Table>
          <TableHeader>
            <TableRow className="bg-surface-warm/70 hover:bg-surface-warm/70">
              <TableHead className="px-6 py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                User
              </TableHead>
              <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                Role
              </TableHead>
              <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                Assigned Outlet
              </TableHead>
              <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                Status
              </TableHead>
              <TableHead className="px-6 py-3 text-right text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }, (_, index) => (
              <TableRow
                key={index}
                className={cn(
                  "border-border/70",
                  index % 2 === 0 ? "bg-card" : "bg-surface-cool/45",
                )}
              >
                <TableCell className="px-6 py-4">
                  <div className="flex items-start gap-3">
                    <Shimmer className="size-10 rounded-xl" />
                    <div className="space-y-1.5">
                      <Shimmer className="h-4 w-32" />
                      <Shimmer className="h-3 w-40" />
                    </div>
                  </div>
                </TableCell>
                <TableCell className="py-4">
                  <Shimmer className="h-5 w-28 rounded-full" />
                </TableCell>
                <TableCell className="py-4">
                  <Shimmer className="h-4 w-36" />
                </TableCell>
                <TableCell className="py-4">
                  <Shimmer className="h-5 w-16 rounded-full" />
                </TableCell>
                <TableCell className="px-6 py-4 text-right">
                  <Shimmer className="ml-auto h-8 w-24 rounded-md" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function MobileAdminUserCard({
  deactivateMutation,
  index,
  market,
  outlets,
  user,
}: {
  deactivateMutation: ReturnType<typeof useDeactivateAdminUser>;
  index: number;
  market: Market;
  outlets: OutletDto[];
  user: SuperAdminAdminUserDto;
}) {
  return (
    <article
      className={cn(
        "rounded-2xl border border-border/70 p-4 shadow-sm",
        index % 2 === 0 ? "bg-card" : "bg-surface-cool/45",
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <UserCog className="size-4" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {user.name}
              </p>
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
            <StatusBadge isActive={user.isActive} />
          </div>
          <div className="flex flex-wrap gap-2">
            <RoleBadge role={user.role} />
            <span className="inline-flex items-center rounded-md border border-border bg-background px-2.5 py-1 text-[0.6875rem] text-foreground">
              {user.outletName ?? "All outlets"}
            </span>
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <EditAdminUserDialog market={market} outlets={outlets} user={user} />
        <Button
          variant="destructive"
          size="icon-sm"
          title={`Deactivate ${user.name}`}
          disabled={!user.isActive || deactivateMutation.isPending}
          onClick={() => {
            if (confirm(`Revoke portal access for ${user.name}?`)) {
              deactivateMutation.mutate(user.id, {
                onError: (error) => {
                  toast.error(
                    getErrorMessage(error, "Could not deactivate admin user."),
                  );
                },
              });
            }
          }}
        >
          <ShieldOff />
        </Button>
      </div>
    </article>
  );
}

function MetricCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  accent?: "primary";
}) {
  return (
    <div
      className={cn(
        "rounded-xl bg-card p-5 shadow-md",
        accent === "primary" &&
          "relative overflow-hidden before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-primary",
      )}
    >
      <p className="text-[0.6875rem] font-medium tracking-[0.04em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-[1.875rem] font-bold leading-none text-foreground">
        {value}
      </p>
      <p className="mt-3 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function EmptyPanel({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
        <UserCog className="size-5" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="max-w-xl text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function RoleBadge({ role }: { role: SuperAdminAdminUserRole }) {
  return (
    <Badge className="border border-primary/20 bg-primary/10 px-2.5 py-1 text-[0.625rem] tracking-[0.12em] text-primary">
      {roleLabel(role)}
    </Badge>
  );
}

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <Badge
      className={cn(
        "border px-2.5 py-1 text-[0.625rem] tracking-[0.16em]",
        isActive
          ? "border-primary/20 bg-primary/10 text-primary"
          : "border-border bg-secondary text-muted-foreground",
      )}
    >
      {isActive ? "Active" : "Inactive"}
    </Badge>
  );
}

function OutletSelectItems({ outlets }: { outlets: OutletDto[] }) {
  return (
    <>
      <SelectItem value={NO_OUTLET}>All outlets (country-wide)</SelectItem>
      {[...outlets]
        .sort((left, right) => left.name.localeCompare(right.name))
        .map((outlet) => (
          <SelectItem key={outlet.id} value={outlet.id}>
            {outlet.name} ({outlet.code})
          </SelectItem>
        ))}
    </>
  );
}

function RoleSelectItems() {
  // Filtered to the live enum values; the SRS labels are applied above.
  return (
    <>
      <SelectItem value="outlet_admin">Restaurant Manager</SelectItem>
      <SelectItem value="kitchen_staff">Kitchen Manager</SelectItem>
      <SelectItem value="reports_viewer">Reports Viewer</SelectItem>
    </>
  );
}

function CreateAdminUserDialog({
  market,
  outlets,
}: {
  market: Market;
  outlets: OutletDto[];
}) {
  const [open, setOpen] = useState(false);
  const createMutation = useCreateAdminUser(market);

  const form = useForm<SuperAdminCreateAdminUserInput>({
    resolver: zodResolver(SuperAdminCreateAdminUserSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "outlet_admin",
      outletId: null,
    },
  });

  function onSubmit(values: SuperAdminCreateAdminUserInput) {
    createMutation.mutate(values, {
      onSuccess: () => {
        setOpen(false);
        form.reset();
      },
      onError: (error) => {
        const message = getErrorMessage(error, "Could not add admin user.");
        form.setError("email", {
          type: "manual",
          message,
        });
        toast.error(message);
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full shadow-sm sm:w-auto">
          <Plus data-icon="inline-start" />
          Add Admin User
        </Button>
      </DialogTrigger>
      <DialogContent
        className={superadminDialogContentClassName}
        showCloseButton={false}
      >
        <DialogHeader className={superadminDialogHeaderClassName}>
          <DialogTitle className="text-lg font-semibold text-foreground">
            Add Admin User
          </DialogTitle>
          <DialogDescription className="text-[0.8125rem] text-muted-foreground">
            Grant portal access. If the email already belongs to a user, the
            new role is added to that account.
          </DialogDescription>
          <DialogClose asChild>
            <Button
              variant="ghost"
              size="icon"
              className={superadminDialogCloseButtonClassName}
            >
              <Plus className="size-4 rotate-45" />
              <span className="sr-only">Close</span>
            </Button>
          </DialogClose>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className={superadminDialogBodyClassName}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input
                        className={inputClassName}
                        placeholder="Asha Rao"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        className={inputClassName}
                        placeholder="asha@example.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className={selectTriggerClassName}>
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className={selectContentClassName}>
                        <SelectGroup>
                          <RoleSelectItems />
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="outletId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assigned Outlet</FormLabel>
                    <Select
                      value={field.value ?? NO_OUTLET}
                      onValueChange={(value) =>
                        field.onChange(value === NO_OUTLET ? null : value)
                      }
                    >
                      <FormControl>
                        <SelectTrigger className={selectTriggerClassName}>
                          <SelectValue placeholder="Select outlet" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className={selectContentClassName}>
                        <SelectGroup>
                          <OutletSelectItems outlets={outlets} />
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <Button
              type="submit"
              className={cn("w-full", superadminPrimaryButtonClassName)}
              disabled={createMutation.isPending}
            >
              <Shield data-icon="inline-start" />
              {createMutation.isPending ? "Adding..." : "Add Admin User"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function EditAdminUserDialog({
  market,
  outlets,
  user,
}: {
  market: Market;
  outlets: OutletDto[];
  user: SuperAdminAdminUserDto;
}) {
  const [open, setOpen] = useState(false);
  const updateMutation = useUpdateAdminUser(market);

  const form = useForm<SuperAdminUpdateAdminUserInput>({
    resolver: zodResolver(SuperAdminUpdateAdminUserSchema),
    defaultValues: {
      role: user.role,
      outletId: user.outletId,
      isActive: user.isActive,
    },
  });

  function onSubmit(values: SuperAdminUpdateAdminUserInput) {
    updateMutation.mutate(
      { id: user.id, data: values },
      {
        onSuccess: () => {
          setOpen(false);
        },
        onError: (error) => {
          const message = getErrorMessage(error, "Could not update admin user.");
          form.setError("role", {
            type: "manual",
            message,
          });
          toast.error(message);
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon-sm" title={`Edit ${user.name}`}>
          <PencilLine />
        </Button>
      </DialogTrigger>
      <DialogContent
        className={superadminDialogContentClassName}
        showCloseButton={false}
      >
        <DialogHeader className={superadminDialogHeaderClassName}>
          <DialogTitle className="text-lg font-semibold text-foreground">
            Edit Admin User
          </DialogTitle>
          <DialogDescription className="text-[0.8125rem] text-muted-foreground">
            Update the role, assigned outlet, or portal access for {user.name}.
          </DialogDescription>
          <DialogClose asChild>
            <Button
              variant="ghost"
              size="icon"
              className={superadminDialogCloseButtonClassName}
            >
              <Plus className="size-4 rotate-45" />
              <span className="sr-only">Close</span>
            </Button>
          </DialogClose>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className={superadminDialogBodyClassName}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <Select
                      value={field.value ?? user.role}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger className={selectTriggerClassName}>
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className={selectContentClassName}>
                        <SelectGroup>
                          <RoleSelectItems />
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="outletId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assigned Outlet</FormLabel>
                    <Select
                      value={field.value ?? NO_OUTLET}
                      onValueChange={(value) =>
                        field.onChange(value === NO_OUTLET ? null : value)
                      }
                    >
                      <FormControl>
                        <SelectTrigger className={selectTriggerClassName}>
                          <SelectValue placeholder="Select outlet" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className={selectContentClassName}>
                        <SelectGroup>
                          <OutletSelectItems outlets={outlets} />
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-xl border border-sidebar-border/25 bg-white px-4 py-3">
                  <div className="space-y-0.5">
                    <FormLabel>Portal Access</FormLabel>
                    <FormDescription>
                      Turn off to revoke this user&apos;s portal access.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value ?? user.isActive}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <Button
              type="submit"
              className={cn("w-full", superadminPrimaryButtonClassName)}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
