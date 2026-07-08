"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bike,
  Check,
  ChefHat,
  Loader2,
  MoreHorizontal,
  Plus,
  Search,
  Store,
} from "lucide-react";
import { toast } from "sonner";

import type {
  AdminStaffRole,
  AdminStaffRoleAssignmentDto,
  AdminStaffUserDto,
} from "@repo/shared";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useCreateAdminStaffRoleAssignment,
  useDeactivateAdminStaffRoleAssignment,
  useUpdateAdminStaffRoleAssignment,
} from "@/hooks/admin/staff/use-staff-role-actions";
import { useAdminStaffRoleAssignments } from "@/hooks/admin/staff/use-staff-role-assignments";
import { useAdminStaffUsers } from "@/hooks/admin/staff/use-staff-users";
import { getErrorMessage } from "@/lib/error";
import { cn } from "@/lib/utils";

type RoleOption = {
  value: AdminStaffRole;
  label: string;
  hint: string;
  icon: typeof ChefHat;
};

const STAFF_ROLES: ReadonlyArray<RoleOption> = [
  {
    value: "kitchen_staff",
    label: "Kitchen Staff",
    hint: "KDS access",
    icon: ChefHat,
  },
  {
    value: "counter_staff",
    label: "Counter Staff",
    hint: "Counter / POS access",
    icon: Store,
  },
  {
    value: "delivery_staff",
    label: "Delivery Staff",
    hint: "Rider / delivery access",
    icon: Bike,
  },
];

function roleLabel(role: AdminStaffRole) {
  return STAFF_ROLES.find((r) => r.value === role)?.label ?? role;
}

export function StaffRolesScreen() {
  const [assignOpen, setAssignOpen] = useState(false);
  const [changeRoleTarget, setChangeRoleTarget] =
    useState<AdminStaffRoleAssignmentDto | null>(null);
  const [deactivateTarget, setDeactivateTarget] =
    useState<AdminStaffRoleAssignmentDto | null>(null);

  const assignmentsQuery = useAdminStaffRoleAssignments();
  const assignments = useMemo(
    () => assignmentsQuery.data ?? [],
    [assignmentsQuery.data],
  );

  const accessibleOutlets = useMemo(() => {
    const map = new Map<string, { id: string; code: string; name: string }>();
    for (const a of assignments) {
      if (!map.has(a.outletId)) {
        map.set(a.outletId, {
          id: a.outletId,
          code: a.outletCode,
          name: a.outletName,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.code.localeCompare(b.code),
    );
  }, [assignments]);

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
            Admin Console
          </p>
          <h1 className="text-2xl font-semibold text-foreground">
            Staff &amp; Roles
          </h1>
          <p className="text-sm text-muted-foreground">
            Assign kitchen, counter, and delivery staff to outlets. Kitchen
            Staff use the KDS, Counter Staff use the counter screen, and
            Delivery Staff use the rider workspace.
          </p>
        </div>
        <Button className="gap-1" onClick={() => setAssignOpen(true)}>
          <Plus className="size-4" /> Assign role
        </Button>
      </header>

      <div className="rounded-xl border border-border bg-card shadow-sm">
        {assignmentsQuery.isLoading ? (
          <StaffRolesTableShimmer />
        ) : assignmentsQuery.isError ? (
          <div className="px-6 py-12 text-center text-sm text-destructive">
            Couldn&apos;t load staff assignments. Please try again.
          </div>
        ) : assignments.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">
            No staff have been assigned yet. Click{" "}
            <span className="font-medium text-foreground">Assign role</span> to
            add the first one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Outlet</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assignments.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium text-foreground">
                      {a.userName}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {a.userEmail}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {a.outletCode}
                      </span>{" "}
                      · {a.outletName}
                    </TableCell>
                    <TableCell>
                      <RoleBadge role={a.role} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge isActive={a.isActive} />
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            aria-label="Open actions"
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onSelect={() => setChangeRoleTarget(a)}
                          >
                            Change role
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            disabled={!a.isActive}
                            onSelect={() => setDeactivateTarget(a)}
                            className="text-destructive focus:text-destructive"
                          >
                            Deactivate
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <AssignRoleDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        accessibleOutlets={accessibleOutlets}
      />

      <ChangeRoleDialog
        assignment={changeRoleTarget}
        onClose={() => setChangeRoleTarget(null)}
      />

      <DeactivateDialog
        assignment={deactivateTarget}
        onClose={() => setDeactivateTarget(null)}
      />
    </section>
  );
}

function AssignRoleDialog({
  open,
  onOpenChange,
  accessibleOutlets,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  accessibleOutlets: Array<{ id: string; code: string; name: string }>;
}) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [role, setRole] = useState<AdminStaffRole>("kitchen_staff");
  const [outletId, setOutletId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const createAssignment = useCreateAdminStaffRoleAssignment();

  useEffect(() => {
    const handle = setTimeout(() => setSearch(searchInput), 250);
    return () => clearTimeout(handle);
  }, [searchInput]);

  useEffect(() => {
    if (!open) {
      setSearchInput("");
      setSearch("");
      setSelectedUserId(null);
      setRole("kitchen_staff");
      setOutletId(null);
      setError(null);
      createAssignment.reset();
    }
    // `createAssignment.reset` is stable; the mutation object isn't, so we
    // intentionally only re-run when `open` changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const usersQuery = useAdminStaffUsers(search);
  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) ?? null,
    [users, selectedUserId],
  );

  const requiresOutletPicker = accessibleOutlets.length > 1;
  const canSubmit = !!selectedUserId && (!requiresOutletPicker || !!outletId);

  async function handleSubmit() {
    setError(null);

    if (!selectedUserId) {
      setError("Please select a user.");
      return;
    }
    if (requiresOutletPicker && !outletId) {
      setError("Please select an outlet.");
      return;
    }

    try {
      await createAssignment.mutateAsync({
        userId: selectedUserId,
        role,
        ...(outletId ? { outletId } : {}),
      });
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't assign the role.",
      );
      toast.error(getErrorMessage(err, "Couldn't assign the role."));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign staff role</DialogTitle>
          <DialogDescription>
            Pick a user and the role they need at this outlet.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          <FieldGroup label="User" htmlFor="staff-user-search">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="staff-user-search"
                placeholder="Search by name or email"
                value={searchInput}
                onChange={(event) => {
                  setSearchInput(event.target.value);
                  setSelectedUserId(null);
                }}
                className="pl-8"
              />
            </div>
            <UserResultsList
              users={users}
              isLoading={usersQuery.isLoading || usersQuery.isFetching}
              selectedUserId={selectedUserId}
              onSelect={setSelectedUserId}
            />
            {selectedUser ? (
              <p className="text-xs text-muted-foreground">
                Selected:{" "}
                <span className="font-medium text-foreground">
                  {selectedUser.name}
                </span>
              </p>
            ) : null}
          </FieldGroup>

          <FieldGroup label="Role">
            <RoleCardPicker value={role} onChange={setRole} />
          </FieldGroup>

          {requiresOutletPicker ? (
            <FieldGroup label="Outlet" htmlFor="staff-outlet">
              <Select
                value={outletId ?? undefined}
                onValueChange={(value) => setOutletId(value)}
              >
                <SelectTrigger id="staff-outlet" className="w-full">
                  <SelectValue placeholder="Select outlet" />
                </SelectTrigger>
                <SelectContent>
                  {accessibleOutlets.map((outlet) => (
                    <SelectItem key={outlet.id} value={outlet.id}>
                      {outlet.code} · {outlet.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldGroup>
          ) : accessibleOutlets.length === 1 ? (
            <p className="text-xs text-muted-foreground">
              Outlet:{" "}
              <span className="font-medium text-foreground">
                {accessibleOutlets[0]!.code} · {accessibleOutlets[0]!.name}
              </span>
            </p>
          ) : null}

          {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={createAssignment.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit || createAssignment.isPending}
            className="gap-1.5"
          >
            {createAssignment.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : null}
            Assign role
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FieldGroup({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} className="text-xs font-medium text-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

function UserResultsList({
  users,
  isLoading,
  selectedUserId,
  onSelect,
}: {
  users: AdminStaffUserDto[];
  isLoading: boolean;
  selectedUserId: string | null;
  onSelect: (userId: string) => void;
}) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-3 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" /> Searching users…
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
        No matching users.
      </div>
    );
  }

  return (
    <ul className="max-h-44 overflow-y-auto rounded-md border border-border bg-card">
      {users.map((user, index) => {
        const isSelected = user.id === selectedUserId;
        return (
          <li key={user.id}>
            <button
              type="button"
              onClick={() => onSelect(user.id)}
              className={cn(
                "flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition-colors",
                index > 0 && "border-t border-border",
                isSelected
                  ? "bg-primary/8 text-foreground"
                  : "hover:bg-muted/60",
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {user.name}
                </p>
                <p className="truncate text-[0.6875rem] text-muted-foreground">
                  {user.email}
                </p>
              </div>
              <span
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full",
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-background text-transparent",
                )}
              >
                <Check className="size-3" />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function RoleCardPicker({
  value,
  onChange,
}: {
  value: AdminStaffRole;
  onChange: (next: AdminStaffRole) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {STAFF_ROLES.map((role) => {
        const isSelected = role.value === value;
        const Icon = role.icon;
        return (
          <button
            key={role.value}
            type="button"
            onClick={() => onChange(role.value)}
            className={cn(
              "flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-left transition-colors",
              isSelected
                ? "border-primary bg-primary/8"
                : "border-border bg-card hover:border-foreground/20 hover:bg-muted/40",
            )}
          >
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-md",
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground",
              )}
            >
              <Icon className="size-3.5" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-sm font-medium text-foreground">
                {role.label}
              </span>
              <span className="text-[0.6875rem] text-muted-foreground">
                {role.hint}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ChangeRoleDialog({
  assignment,
  onClose,
}: {
  assignment: AdminStaffRoleAssignmentDto | null;
  onClose: () => void;
}) {
  const [role, setRole] = useState<AdminStaffRole>("kitchen_staff");
  const [error, setError] = useState<string | null>(null);
  const updateAssignment = useUpdateAdminStaffRoleAssignment();

  useEffect(() => {
    if (assignment) {
      setRole(assignment.role);
      setError(null);
      updateAssignment.reset();
    }
    // Only react to a new assignment target; the mutation object identity
    // changes every render and would otherwise loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignment?.id, assignment?.role]);

  async function handleSubmit() {
    if (!assignment) return;
    setError(null);

    try {
      await updateAssignment.mutateAsync({
        id: assignment.id,
        data: { role, isActive: true },
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't update the role.",
      );
      toast.error(getErrorMessage(err, "Couldn't update the role."));
    }
  }

  const isUnchanged = assignment ? role === assignment.role : true;

  return (
    <Dialog
      open={assignment !== null}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change role</DialogTitle>
          <DialogDescription>
            {assignment
              ? `Update ${assignment.userName}'s role at ${assignment.outletCode}.`
              : null}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <RoleCardPicker value={role} onChange={setRole} />
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={updateAssignment.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={updateAssignment.isPending || isUnchanged}
            className="gap-1.5"
          >
            {updateAssignment.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : null}
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeactivateDialog({
  assignment,
  onClose,
}: {
  assignment: AdminStaffRoleAssignmentDto | null;
  onClose: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const deactivate = useDeactivateAdminStaffRoleAssignment();

  useEffect(() => {
    if (assignment) {
      setError(null);
      deactivate.reset();
    }
    // Only react when the target assignment changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignment?.id]);

  async function handleConfirm() {
    if (!assignment) return;
    setError(null);

    try {
      await deactivate.mutateAsync(assignment.id);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't deactivate the role.",
      );
      toast.error(getErrorMessage(err, "Couldn't deactivate the role."));
    }
  }

  return (
    <Dialog
      open={assignment !== null}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Deactivate staff role</DialogTitle>
          <DialogDescription>
            This removes the staff member&apos;s access for this outlet
            immediately. You can re-assign the same role later.
          </DialogDescription>
        </DialogHeader>

        {assignment ? (
          <div className="rounded-md border border-border bg-muted/40 px-3 py-2.5 text-xs">
            <p className="font-medium text-foreground">{assignment.userName}</p>
            <p className="text-muted-foreground">{assignment.userEmail}</p>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-muted-foreground">
              <RoleBadge role={assignment.role} />
              <span>at</span>
              <span className="font-medium text-foreground">
                {assignment.outletCode}
              </span>
              <span>· {assignment.outletName}</span>
            </p>
          </div>
        ) : null}

        {error ? <p className="text-xs text-destructive">{error}</p> : null}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={deactivate.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={deactivate.isPending}
            className="gap-1.5"
          >
            {deactivate.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : null}
            Deactivate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StaffRolesTableShimmer() {
  return (
    <ShimmerTable
      className="overflow-x-auto"
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Outlet</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
      }
      renderCells={() => (
        <>
          <TableCell>
            <Shimmer className="h-4 w-28" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-40" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-36" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-5 w-24 rounded-full" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-5 w-16 rounded-full" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-8 w-10 rounded-md" />
          </TableCell>
        </>
      )}
      mobile={
        <div className="overflow-x-auto md:hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Outlet</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 4 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Shimmer className="h-4 w-28" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-40" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-36" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-5 w-24 rounded-full" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-5 w-16 rounded-full" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-8 w-10 rounded-md" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      }
    />
  );
}

function RoleBadge({ role }: { role: AdminStaffRole }) {
  const toneByRole: Record<AdminStaffRole, string> = {
    kitchen_staff: "bg-amber-100 text-amber-700",
    counter_staff: "bg-sky-100 text-sky-700",
    delivery_staff: "bg-violet-100 text-violet-700",
  };
  return (
    <Badge
      variant="outline"
      className={cn("border-transparent", toneByRole[role])}
    >
      {roleLabel(role)}
    </Badge>
  );
}

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "border-transparent",
        isActive
          ? "bg-emerald-100 text-emerald-700"
          : "bg-rose-100 text-rose-700",
      )}
    >
      {isActive ? "Active" : "Inactive"}
    </Badge>
  );
}
