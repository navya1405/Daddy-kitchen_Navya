"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDeferredValue, useState } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import {
  Building2,
  MapPin,
  PencilLine,
  Plus,
  Search,
  Shield,
  Trash2,
  Users,
} from "lucide-react";

import {
  AdminGrantOutletAccessSchema,
  OutletOperatingHoursSchema,
  type AdminCreateOutletInput,
  type AdminGrantOutletAccessInput,
  type BasicUserDto,
  type Market,
  type OutletDto,
  type SuperAdminAdminUserRole,
} from "@repo/shared";
import {
  useSuperAdminOutlets,
  useSuperAdminUsers,
} from "@/hooks/superadmin/outlets/use-outlets";
import {
  useCreateOutlet,
  useDeleteOutlet,
  useGrantOutletAccess,
  useUpdateOutlet,
} from "@/hooks/superadmin/outlets/use-outlets-mutations";
import {
  useDeactivateAdminUser,
  useSuperAdminAdminUsers,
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
import { Textarea } from "@/components/ui/textarea";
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
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/lib/error";
import { formatPostalCodeInput } from "@/lib/postal-code";

type OutletsManagerProps = {
  market: Market;
};

const optionalTextField = (max: number) => z.string().trim().max(max);

// SRS labels for the membership roles surfaced in the assign-admin dialog.
const ADMIN_ROLE_LABELS: Record<SuperAdminAdminUserRole, string> = {
  outlet_admin: "Restaurant Manager",
  kitchen_staff: "Kitchen Manager",
  reports_viewer: "Reports Viewer",
};

function adminRoleLabel(role: SuperAdminAdminUserRole) {
  return ADMIN_ROLE_LABELS[role] ?? role;
}

function isOptionalNumberString(value: string, allowNegative = true) {
  const trimmed = value.trim();

  if (!trimmed) {
    return true;
  }

  return allowNegative
    ? /^-?\d+(\.\d+)?$/.test(trimmed)
    : /^\d+(\.\d+)?$/.test(trimmed);
}

const outletFormSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .regex(/^[A-Z0-9-]+$/, {
      message: "Code must use uppercase letters, numbers, and hyphens only.",
    }),
  name: z.string().trim().min(2).max(80),
  city: optionalTextField(80),
  address: optionalTextField(255),
  postalCode: optionalTextField(32),
  phone: optionalTextField(32),
  email: z.union([z.literal(""), z.string().trim().email()]),
  timezone: optionalTextField(80),
  latitude: z.string().refine((value) => isOptionalNumberString(value), {
    message: "Latitude must be a valid number.",
  }),
  longitude: z.string().refine((value) => isOptionalNumberString(value), {
    message: "Longitude must be a valid number.",
  }),
  defaultDeliveryRadiusKm: z
    .string()
    .refine((value) => isOptionalNumberString(value, false), {
      message: "Delivery radius must be a valid non-negative number.",
    }),
  operatingHours: z.string(),
  isActive: z.boolean(),
});

type OutletFormValues = z.infer<typeof outletFormSchema>;

function normalizeOptionalText(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function normalizeOptionalNumber(value: string) {
  const trimmed = value.trim();
  return trimmed ? Number(trimmed) : null;
}

function formatOptionalNumber(value: number | null) {
  return value == null ? "" : String(value);
}

function formatOperatingHours(value: unknown | null) {
  if (value == null) {
    return "";
  }

  return JSON.stringify(value, null, 2);
}

function createDefaultOutletFormValues(outlet?: OutletDto): OutletFormValues {
  return {
    code: outlet?.code ?? "",
    name: outlet?.name ?? "",
    city: outlet?.city ?? "",
    address: outlet?.address ?? "",
    postalCode: outlet?.postalCode ?? "",
    phone: outlet?.phone ?? "",
    email: outlet?.email ?? "",
    timezone: outlet?.timezone ?? "",
    latitude: formatOptionalNumber(outlet?.latitude ?? null),
    longitude: formatOptionalNumber(outlet?.longitude ?? null),
    defaultDeliveryRadiusKm: formatOptionalNumber(
      outlet?.defaultDeliveryRadiusKm ?? null,
    ),
    operatingHours: formatOperatingHours(outlet?.operatingHours ?? null),
    isActive: outlet?.isActive ?? true,
  };
}

function normalizeOutletPayload(values: OutletFormValues, market: Market) {
  const operatingHoursInput = values.operatingHours.trim();
  let operatingHours: AdminCreateOutletInput["operatingHours"] = null;

  if (operatingHoursInput) {
    try {
      const parsed = OutletOperatingHoursSchema.safeParse(
        JSON.parse(operatingHoursInput),
      );
      if (!parsed.success) {
        return {
          error: "Operating hours must contain valid HH:mm-HH:mm intervals for all seven days.",
        } as const;
      }
      operatingHours = parsed.data;
    } catch {
      return {
        error: "Operating hours must be valid JSON.",
      } as const;
    }
  }

  return {
    data: {
      code: values.code,
      name: values.name,
      city: normalizeOptionalText(values.city),
      address: normalizeOptionalText(values.address),
      postalCode: normalizeOptionalText(
        formatPostalCodeInput(values.postalCode, market),
      ),
      phone: normalizeOptionalText(values.phone),
      email: normalizeOptionalText(values.email),
      timezone: normalizeOptionalText(values.timezone),
      latitude: normalizeOptionalNumber(values.latitude),
      longitude: normalizeOptionalNumber(values.longitude),
      defaultDeliveryRadiusKm: normalizeOptionalNumber(
        values.defaultDeliveryRadiusKm,
      ),
      operatingHours,
      isActive: values.isActive,
    } satisfies AdminCreateOutletInput,
  } as const;
}

export function OutletsManager({ market }: OutletsManagerProps) {
  const outletsQuery = useSuperAdminOutlets(market);
  const usersQuery = useSuperAdminUsers(market);
  const { data: outlets, isLoading } = outletsQuery;
  const { data: users } = usersQuery;
  const deleteMutation = useDeleteOutlet(market);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const deferredQuery = useDeferredValue(query);

  const outletList = outlets ?? [];
  const filteredOutlets = [...outletList]
    .sort((left, right) => left.name.localeCompare(right.name))
    .filter((outlet) => {
      const normalizedQuery = deferredQuery.trim().toLowerCase();
      const matchesQuery =
        normalizedQuery.length === 0 ||
        outlet.name.toLowerCase().includes(normalizedQuery) ||
        outlet.code.toLowerCase().includes(normalizedQuery) ||
        outlet.city?.toLowerCase().includes(normalizedQuery) ||
        outlet.address?.toLowerCase().includes(normalizedQuery);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? outlet.isActive : !outlet.isActive);

      return matchesQuery && matchesStatus;
    });

  const activeOutlets = outletList.filter((outlet) => outlet.isActive).length;
  const inactiveOutlets = outletList.length - activeOutlets;
  const cityCoverage = new Set(
    outletList.map((outlet) => outlet.city?.trim()).filter(Boolean),
  ).size;
  const connectedUsers = users?.length ?? 0;

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <h2 className="text-xl font-bold text-foreground sm:text-2xl">
            Outlet Management
          </h2>
          <p className="mt-1 text-[0.8125rem] text-muted-foreground">
            Configure outlet records, track live availability, and assign local
            outlet admins for the {market} market.
          </p>
        </div>
        <CreateOutletDialog market={market} />
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Outlets"
          value={String(outletList.length)}
          hint={`${market} market registry`}
          accent="primary"
        />
        <MetricCard
          label="Active Outlets"
          value={String(activeOutlets)}
          hint={`${inactiveOutlets} currently inactive`}
        />
        <MetricCard
          label="Cities Covered"
          value={String(cityCoverage)}
          hint="Operational footprint"
        />
        <MetricCard
          label="Admin Users"
          value={String(connectedUsers)}
          hint="Eligible for outlet access"
        />
      </section>

      <Card className="overflow-hidden border-border/80 shadow-md">
        <CardHeader className="gap-4 border-b border-border/70 bg-card px-6 py-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>All Outlets</CardTitle>
              <CardDescription>
                Search by outlet name, code, city, or address. Use quick actions
                to edit records, grant access, or remove an outlet.
              </CardDescription>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
              <div className="relative w-full sm:min-w-72 sm:flex-1 lg:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search outlets"
                  className="pl-9"
                />
              </div>
              <Select
                value={statusFilter}
                onValueChange={(value: "all" | "active" | "inactive") =>
                  setStatusFilter(value)
                }
              >
                <SelectTrigger className="w-full sm:w-44">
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
          {isLoading ? (
            <OutletsTableShimmer />
          ) : outletsQuery.isError || usersQuery.isError ? (
            <div className="p-6">
              <PageStatusPanel
                title="Couldn't load outlet management data"
                description={
                  outletsQuery.error instanceof Error
                    ? outletsQuery.error.message
                    : usersQuery.error instanceof Error
                      ? usersQuery.error.message
                      : "We couldn't reach the API for outlet management."
                }
                actions={
                  <Button
                    variant="outline"
                    onClick={() => {
                      void Promise.all([
                        outletsQuery.refetch(),
                        usersQuery.refetch(),
                      ]);
                    }}
                  >
                    Try again
                  </Button>
                }
              />
            </div>
          ) : !outletList.length ? (
            <EmptyPanel
              title="No outlets available yet"
              description="Create the first outlet for this market to begin assigning local admin access and managing availability."
            />
          ) : !filteredOutlets.length ? (
            <EmptyPanel
              title="No outlets match the current filters"
              description="Adjust the search or status filter to see more outlet records."
            />
          ) : (
            <>
              <div className="grid gap-3 p-4 lg:hidden">
                {filteredOutlets.map((outlet, index) => (
                  <MobileOutletCard
                    key={outlet.id}
                    deleteMutation={deleteMutation}
                    index={index}
                    market={market}
                    outlet={outlet}
                    users={users ?? []}
                  />
                ))}
              </div>
              <div className="hidden lg:block">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-surface-warm/70 hover:bg-surface-warm/70">
                      <TableHead className="px-6 py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Outlet
                      </TableHead>
                      <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Code
                      </TableHead>
                      <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Location
                      </TableHead>
                      <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Status
                      </TableHead>
                      <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Updated
                      </TableHead>
                      <TableHead className="px-6 py-3 text-right text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredOutlets.map((outlet, index) => (
                      <TableRow
                        key={outlet.id}
                        className={cn(
                          "border-border/70",
                          index % 2 === 0 ? "bg-card" : "bg-surface-cool/45",
                        )}
                      >
                        <TableCell className="px-6 py-4">
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                              <Building2 className="size-4" />
                            </div>
                            <div className="min-w-0 space-y-1">
                              <p className="truncate text-[0.8125rem] font-semibold text-foreground">
                                {outlet.name}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {outlet.address || "Address not added yet"}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <span className="rounded-md bg-secondary px-2.5 py-1 text-[0.6875rem] font-semibold tracking-[0.14em] text-primary">
                            {outlet.code}
                          </span>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="flex items-center gap-2 text-[0.8125rem] text-foreground">
                            <MapPin className="size-3.5 text-muted-foreground" />
                            <span>{outlet.city || "City not set"}</span>
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <OutletStatusBadge isActive={outlet.isActive} />
                        </TableCell>
                        <TableCell className="py-4 text-[0.8125rem] text-muted-foreground">
                          {formatUpdatedAt(outlet.updatedAt)}
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <div className="flex flex-wrap justify-end gap-2">
                            <EditOutletDialog market={market} outlet={outlet} />
                            <GrantAccessDialog
                              market={market}
                              outlet={outlet}
                              users={users ?? []}
                            />
                            <Button
                              variant="destructive"
                              size="icon-sm"
                              title={`Delete ${outlet.name}`}
                              onClick={() => {
                                if (
                                  confirm(
                                    `Are you sure you want to delete ${outlet.name}?`,
                                  )
                                ) {
                                  deleteMutation.mutate(outlet.id, {
                                    onError: (error) => {
                                      toast.error(
                                        getErrorMessage(
                                          error,
                                          "Could not delete outlet.",
                                        ),
                                      );
                                    },
                                  });
                                }
                              }}
                            >
                              <Trash2 />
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

function OutletsTableShimmer() {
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
                <Shimmer className="h-3 w-20" />
                <Shimmer className="h-3 w-48" />
                <Shimmer className="h-5 w-16 rounded-full" />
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
                Outlet
              </TableHead>
              <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                Code
              </TableHead>
              <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                Location
              </TableHead>
              <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                Status
              </TableHead>
              <TableHead className="py-3 text-[0.6875rem] uppercase tracking-[0.16em] text-muted-foreground">
                Updated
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
                      <Shimmer className="h-4 w-36" />
                      <Shimmer className="h-3 w-48" />
                    </div>
                  </div>
                </TableCell>
                <TableCell className="py-4">
                  <Shimmer className="h-4 w-16" />
                </TableCell>
                <TableCell className="py-4">
                  <Shimmer className="h-4 w-40" />
                </TableCell>
                <TableCell className="py-4">
                  <Shimmer className="h-5 w-16 rounded-full" />
                </TableCell>
                <TableCell className="py-4">
                  <Shimmer className="h-3 w-28" />
                </TableCell>
                <TableCell className="px-6 py-4 text-right">
                  <Shimmer className="ml-auto h-8 w-28 rounded-md" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function MobileOutletCard({
  deleteMutation,
  index,
  market,
  outlet,
  users,
}: {
  deleteMutation: ReturnType<typeof useDeleteOutlet>;
  index: number;
  market: Market;
  outlet: OutletDto;
  users: BasicUserDto[];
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
          <Building2 className="size-4" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {outlet.name}
              </p>
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {outlet.address || "Address not added yet"}
              </p>
            </div>
            <OutletStatusBadge isActive={outlet.isActive} />
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-md bg-secondary px-2.5 py-1 text-[0.6875rem] font-semibold tracking-[0.14em] text-primary">
              {outlet.code}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-[0.6875rem] text-foreground">
              <MapPin className="size-3.5 text-muted-foreground" />
              {outlet.city || "City not set"}
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="font-medium text-muted-foreground">Updated</dt>
              <dd className="mt-1 text-foreground">
                {formatUpdatedAt(outlet.updatedAt)}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-muted-foreground">Market</dt>
              <dd className="mt-1 uppercase text-foreground">{market}</dd>
            </div>
          </dl>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <EditOutletDialog market={market} outlet={outlet} />
        <GrantAccessDialog market={market} outlet={outlet} users={users} />
        <Button
          variant="destructive"
          size="icon-sm"
          title={`Delete ${outlet.name}`}
          onClick={() => {
            if (confirm(`Are you sure you want to delete ${outlet.name}?`)) {
              deleteMutation.mutate(outlet.id, {
                onError: (error) => {
                  toast.error(
                    getErrorMessage(error, "Could not delete outlet."),
                  );
                },
              });
            }
          }}
        >
          <Trash2 />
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
        <Building2 className="size-5" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="max-w-xl text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function OutletStatusBadge({ isActive }: { isActive: boolean }) {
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

function formatUpdatedAt(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function OutletFormFields({
  form,
  market,
  submitLabel,
  isPending,
}: {
  form: UseFormReturn<OutletFormValues>;
  market: Market;
  submitLabel: string;
  isPending: boolean;
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <FormField
          control={form.control}
          name="code"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Outlet Code</FormLabel>
              <FormControl>
                <Input
                  className="h-10 rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20"
                  placeholder="E.g. BLR-01"
                  {...field}
                  value={field.value}
                  onChange={(event) =>
                    field.onChange(event.target.value.toUpperCase())
                  }
                />
              </FormControl>
              <FormDescription>
                Use uppercase letters, numbers, and hyphens only.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Outlet Name</FormLabel>
              <FormControl>
                <Input
                  className="h-10 rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20"
                  placeholder="Koramangala Kitchen"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="city"
          render={({ field }) => (
            <FormItem>
              <FormLabel>City</FormLabel>
              <FormControl>
                <Input
                  className="h-10 rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20"
                  placeholder="Bangalore"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="postalCode"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Postal Code</FormLabel>
              <FormControl>
                <Input
                  className="h-10 rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20"
                  placeholder={market === "IN" ? "560034" : "SW1A 1AA"}
                  {...field}
                  value={field.value}
                  onChange={(event) =>
                    field.onChange(
                      formatPostalCodeInput(event.target.value, market),
                    )
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem className="sm:col-span-2 xl:col-span-3">
              <FormLabel>Address</FormLabel>
              <FormControl>
                <Input
                  className="h-10 rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20"
                  placeholder="12 Market Street"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone</FormLabel>
              <FormControl>
                <Input
                  className="h-10 rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20"
                  placeholder="+91 98765 43210"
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
                  className="h-10 rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20"
                  placeholder="outlet@example.com"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="timezone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Timezone</FormLabel>
              <FormControl>
                <Input
                  className="h-10 rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20"
                  placeholder="Asia/Kolkata"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="defaultDeliveryRadiusKm"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Delivery Radius (km)</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  className="h-10 rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20"
                  placeholder="5"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="latitude"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Latitude</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="0.000001"
                  className="h-10 rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20"
                  placeholder="12.935223"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="longitude"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Longitude</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="0.000001"
                  className="h-10 rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20"
                  placeholder="77.624481"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="isActive"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select
                value={field.value ? "active" : "inactive"}
                onValueChange={(value) => field.onChange(value === "active")}
              >
                <FormControl>
                  <SelectTrigger className="h-10 w-full rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20">
                    <SelectValue placeholder="Select outlet status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="theme-superadmin border border-sidebar-border/25 bg-card shadow-[0_18px_48px_rgba(31,31,31,0.18)] ring-1 ring-sidebar-border/10">
                  <SelectGroup>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="operatingHours"
          render={({ field }) => (
            <FormItem className="sm:col-span-2 xl:col-span-3">
              <FormLabel>Operating Hours (JSON)</FormLabel>
              <FormControl>
                <Textarea
                  rows={6}
                  className="rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20"
                  placeholder='{"monday":[{"open":"09:00","close":"22:00"}]}'
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Optional metadata only. This does not enforce outlet
                availability.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <Button
        type="submit"
        className={cn("w-full", superadminPrimaryButtonClassName)}
        disabled={isPending}
      >
        {isPending ? "Saving..." : submitLabel}
      </Button>
    </>
  );
}

const superadminDialogContentClassName =
  "theme-superadmin w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] gap-0 overflow-hidden rounded-[24px] border border-sidebar-border/20 bg-card p-0 text-card-foreground shadow-[0_32px_90px_rgba(31,31,31,0.28)] ring-1 ring-sidebar-border/12 sm:rounded-[28px] sm:max-w-3xl lg:max-w-5xl xl:max-w-6xl max-h-[calc(100vh-1rem)]";

const superadminDialogHeaderClassName =
  "relative gap-1 border-b border-border/80 bg-linear-to-r from-secondary via-surface-cool to-card px-4 py-5 sm:px-6 sm:py-6";

const superadminDialogBodyClassName =
  "flex max-h-[calc(100vh-9rem)] flex-col gap-4 overflow-y-auto bg-card px-4 py-5 sm:px-6 sm:py-6";

const superadminPrimaryButtonClassName =
  "h-11 rounded-xl bg-primary text-primary-foreground shadow-none hover:bg-accent";

const superadminDialogCloseButtonClassName =
  "absolute right-4 top-4 size-9 rounded-full border border-sidebar-border/20 bg-white text-muted-foreground hover:bg-secondary hover:text-foreground";

function CreateOutletDialog({ market }: { market: Market }) {
  const [open, setOpen] = useState(false);
  const createMutation = useCreateOutlet(market);

  const form = useForm<OutletFormValues>({
    resolver: zodResolver(outletFormSchema),
    defaultValues: createDefaultOutletFormValues(),
  });

  function onSubmit(values: OutletFormValues) {
    const payload = normalizeOutletPayload(values, market);

    if ("error" in payload) {
      form.setError("operatingHours", {
        type: "manual",
        message: payload.error,
      });
      return;
    }

    createMutation.mutate(payload.data, {
      onSuccess: () => {
        setOpen(false);
        form.reset(createDefaultOutletFormValues());
      },
      onError: (error) => {
        toast.error(getErrorMessage(error, "Could not create outlet."));
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full shadow-sm sm:w-auto">
          <Plus data-icon="inline-start" />
          Add Outlet
        </Button>
      </DialogTrigger>
      <DialogContent
        className={superadminDialogContentClassName}
        showCloseButton={false}
      >
        <DialogHeader className={superadminDialogHeaderClassName}>
          <DialogTitle className="text-lg font-semibold text-foreground">
            Create New Outlet
          </DialogTitle>
          <DialogDescription className="text-[0.8125rem] text-muted-foreground">
            Add a new kitchen location. The outlet code must be unique.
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
            <OutletFormFields
              form={form}
              market={market}
              submitLabel="Create Outlet"
              isPending={createMutation.isPending}
            />
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function EditOutletDialog({
  market,
  outlet,
}: {
  market: Market;
  outlet: OutletDto;
}) {
  const [open, setOpen] = useState(false);
  const updateMutation = useUpdateOutlet(market);

  const form = useForm<OutletFormValues>({
    resolver: zodResolver(outletFormSchema),
    defaultValues: createDefaultOutletFormValues(outlet),
  });

  function onSubmit(values: OutletFormValues) {
    const payload = normalizeOutletPayload(values, market);

    if ("error" in payload) {
      form.setError("operatingHours", {
        type: "manual",
        message: payload.error,
      });
      return;
    }

    updateMutation.mutate(
      { id: outlet.id, data: payload.data },
      {
        onSuccess: () => {
          setOpen(false);
        },
        onError: (error) => {
          toast.error(getErrorMessage(error, "Could not update outlet."));
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon-sm" title={`Edit ${outlet.name}`}>
          <PencilLine />
        </Button>
      </DialogTrigger>
      <DialogContent
        className={superadminDialogContentClassName}
        showCloseButton={false}
      >
        <DialogHeader className={superadminDialogHeaderClassName}>
          <DialogTitle className="text-lg font-semibold text-foreground">
            Edit Outlet
          </DialogTitle>
          <DialogDescription className="text-[0.8125rem] text-muted-foreground">
            Update the outlet profile, contact details, and operational status
            for {outlet.name}.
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
            <OutletFormFields
              form={form}
              market={market}
              submitLabel="Save Changes"
              isPending={updateMutation.isPending}
            />
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function GrantAccessDialog({
  market,
  outlet,
  users,
}: {
  market: Market;
  outlet: OutletDto;
  users: BasicUserDto[];
}) {
  const [open, setOpen] = useState(false);
  const [userQuery, setUserQuery] = useState("");
  const grantMutation = useGrantOutletAccess();
  const adminUsersQuery = useSuperAdminAdminUsers(market);
  const deactivateMutation = useDeactivateAdminUser(market);

  const currentAdmins = (adminUsersQuery.data ?? [])
    .filter((admin) => admin.outletId === outlet.id && admin.isActive)
    .sort((left, right) => left.name.localeCompare(right.name));

  const form = useForm<AdminGrantOutletAccessInput>({
    resolver: zodResolver(AdminGrantOutletAccessSchema),
    defaultValues: {
      userId: "",
      role: "outlet_admin",
    },
  });

  const deferredUserQuery = useDeferredValue(userQuery);
  const normalizedUserQuery = deferredUserQuery.trim().toLowerCase();
  const filteredUsers = users.filter((user) => {
    if (!normalizedUserQuery) {
      return true;
    }

    return (
      user.name.toLowerCase().includes(normalizedUserQuery) ||
      user.email.toLowerCase().includes(normalizedUserQuery)
    );
  });

  function onSubmit(data: AdminGrantOutletAccessInput) {
    grantMutation.mutate(
      { id: outlet.id, data: { ...data, role: "outlet_admin" } },
      {
        onSuccess: () => {
          void adminUsersQuery.refetch();
          form.reset();
          setUserQuery("");
        },
        onError: (error) => {
          toast.error(getErrorMessage(error, "Could not grant outlet access."));
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          title="Assign Outlet Admin"
          className="flex-1 sm:flex-none"
        >
          <Users data-icon="inline-start" />
          Assign Admin
        </Button>
      </DialogTrigger>
      <DialogContent
        className={superadminDialogContentClassName}
        showCloseButton={false}
      >
        <DialogHeader className={superadminDialogHeaderClassName}>
          <DialogTitle className="text-lg font-semibold text-foreground">
            Assign Outlet Admin
          </DialogTitle>
          <DialogDescription className="text-[0.8125rem] text-muted-foreground">
            Grant outlet admin access for {outlet.name}.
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
            <input
              type="hidden"
              {...form.register("role")}
              value="outlet_admin"
            />
            <div className="space-y-2">
              <p className="text-sm font-medium leading-none text-foreground">
                Current admins ({currentAdmins.length})
              </p>
              {adminUsersQuery.isLoading ? (
                <p className="text-xs text-muted-foreground">
                  Loading current admins…
                </p>
              ) : currentAdmins.length === 0 ? (
                <p className="rounded-xl border border-dashed border-sidebar-border/30 bg-secondary/40 px-3 py-3 text-xs text-muted-foreground">
                  No admins are assigned to {outlet.name} yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {currentAdmins.map((admin) => (
                    <li
                      key={admin.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-sidebar-border/25 bg-white px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[0.8125rem] font-semibold text-foreground">
                          {admin.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {admin.email} · {adminRoleLabel(admin.role)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={deactivateMutation.isPending}
                        onClick={() => {
                          if (
                            confirm(
                              `Remove ${admin.name}'s access to ${outlet.name}?`,
                            )
                          ) {
                            deactivateMutation.mutate(admin.id, {
                              onError: (error) => {
                                toast.error(
                                  getErrorMessage(
                                    error,
                                    "Could not remove admin access.",
                                  ),
                                );
                              },
                            });
                          }
                        }}
                      >
                        <Trash2 data-icon="inline-start" />
                        Remove
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="space-y-2">
              <label
                htmlFor={`grant-access-search-${outlet.id}`}
                className="text-sm leading-none font-medium"
              >
                Search users
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id={`grant-access-search-${outlet.id}`}
                  value={userQuery}
                  onChange={(event) => setUserQuery(event.target.value)}
                  placeholder="Search by name or email"
                  className="h-10 rounded-xl border-sidebar-border/25 bg-white pl-9 shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20"
                />
              </div>
            </div>
            <FormField
              control={form.control}
              name="userId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>User</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="h-10 w-full rounded-xl border-sidebar-border/25 bg-white shadow-none focus-visible:border-sidebar-border focus-visible:ring-4 focus-visible:ring-sidebar-ring/20">
                        <SelectValue
                          placeholder={
                            users.length ? "Select a user" : "No users found"
                          }
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="theme-superadmin border border-sidebar-border/25 bg-card shadow-[0_18px_48px_rgba(31,31,31,0.18)] ring-1 ring-sidebar-border/10">
                      <SelectGroup>
                        {filteredUsers.map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.name} ({u.email})
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {filteredUsers.length
                      ? `Showing ${filteredUsers.length} matching user${filteredUsers.length === 1 ? "" : "s"} for ${outlet.name}.`
                      : `No users match "${userQuery.trim()}".`}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              className={cn("w-full", superadminPrimaryButtonClassName)}
              disabled={grantMutation.isPending || filteredUsers.length === 0}
            >
              <Shield data-icon="inline-start" />
              {grantMutation.isPending ? "Granting..." : "Confirm Access"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
