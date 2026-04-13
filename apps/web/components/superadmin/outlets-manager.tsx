"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Plus, Trash2, Shield } from "lucide-react";

import {
  AdminCreateOutletSchema,
  AdminGrantOutletAccessSchema,
  type AdminCreateOutletInput,
  type AdminGrantOutletAccessInput,
  type Market,
  type OutletDto,
} from "@repo/shared";
import {
  useSuperAdminOutlets,
  useSuperAdminUsers,
} from "@/hooks/superadmin/outlets/use-outlets";
import {
  useCreateOutlet,
  useDeleteOutlet,
  useGrantOutletAccess,
} from "@/hooks/superadmin/outlets/use-outlets-mutations";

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

type OutletsManagerProps = {
  market: Market;
};

export function OutletsManager({ market }: OutletsManagerProps) {
  const { data: outlets, isLoading } = useSuperAdminOutlets(market);
  const deleteMutation = useDeleteOutlet(market);

  return (
    <Card className="mt-6">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Outlets Manager</CardTitle>
          <CardDescription>
            Manage your market-specific outlets and assign local admins.
          </CardDescription>
        </div>
        <CreateOutletDialog market={market} />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading outlets...</p>
        ) : !outlets?.length ? (
          <p className="text-sm text-muted-foreground">
            No outlets found in this market.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {outlets.map((outlet) => (
                <TableRow key={outlet.id}>
                  <TableCell className="font-medium">{outlet.code}</TableCell>
                  <TableCell>{outlet.name}</TableCell>
                  <TableCell>{outlet.city || "-"}</TableCell>
                  <TableCell>
                    {outlet.isActive ? (
                      <Badge variant="default">Active</Badge>
                    ) : (
                      <Badge variant="secondary">Inactive</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <GrantAccessDialog market={market} outlet={outlet} />
                      <Button
                        variant="destructive"
                        size="icon"
                        title="Delete Outlet"
                        onClick={() => {
                          if (
                            confirm(
                              `Are you sure you want to delete ${outlet.name}?`,
                            )
                          ) {
                            deleteMutation.mutate(outlet.id);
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
        )}
      </CardContent>
    </Card>
  );
}

function CreateOutletDialog({ market }: { market: Market }) {
  const [open, setOpen] = useState(false);
  const createMutation = useCreateOutlet(market);

  const form = useForm<AdminCreateOutletInput>({
    resolver: zodResolver(AdminCreateOutletSchema),
    defaultValues: {
      code: "",
      name: "",
      city: "",
      address: "",
      isActive: true,
    },
  });

  function onSubmit(data: AdminCreateOutletInput) {
    createMutation.mutate(
      {
        ...data,
        city: data.city?.trim() ? data.city.trim() : null,
        address: data.address?.trim() ? data.address.trim() : null,
      },
      {
        onSuccess: () => {
          setOpen(false);
          form.reset();
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus data-icon="inline-start" />
          Add Outlet
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Outlet</DialogTitle>
          <DialogDescription>
            Add a new kitchen location. The outlet code must be unique.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Outlet Code</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="E.g. BLR-01"
                      {...field}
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
                    <Input placeholder="Koramangala Kitchen" {...field} />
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
                  <FormLabel>City (Optional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Bangalore"
                      {...field}
                      value={field.value || ""}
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
                <FormItem>
                  <FormLabel>Address (Optional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="12 Market Street"
                      {...field}
                      value={field.value ?? ""}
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
                    onValueChange={(value) =>
                      field.onChange(value === "active")
                    }
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select outlet status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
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
            <Button
              type="submit"
              className="w-full"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? "Saving..." : "Create Outlet"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function GrantAccessDialog({
  market,
  outlet,
}: {
  market: Market;
  outlet: OutletDto;
}) {
  const [open, setOpen] = useState(false);
  const { data: users, isLoading: usersLoading } = useSuperAdminUsers(market);
  const grantMutation = useGrantOutletAccess();

  const form = useForm<AdminGrantOutletAccessInput>({
    resolver: zodResolver(AdminGrantOutletAccessSchema),
    defaultValues: {
      userId: "",
      role: "outlet_admin",
    },
  });

  function onSubmit(data: AdminGrantOutletAccessInput) {
    grantMutation.mutate(
      { id: outlet.id, data: { ...data, role: "outlet_admin" } },
      {
        onSuccess: () => {
          setOpen(false);
          form.reset();
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" title="Grant Access">
          <Shield />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Grant Access to {outlet.name}</DialogTitle>
          <DialogDescription>
            Assign a user as an admin to this outlet.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <input
              type="hidden"
              {...form.register("role")}
              value="outlet_admin"
            />
            <FormField
              control={form.control}
              name="userId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>User</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue
                          placeholder={
                            usersLoading ? "Loading users..." : "Select a user"
                          }
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectGroup>
                        {users?.map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.name} ({u.email})
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    This grants outlet admin access for {outlet.name}.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              className="w-full"
              disabled={grantMutation.isPending}
            >
              {grantMutation.isPending ? "Granting..." : "Confirm Access"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
