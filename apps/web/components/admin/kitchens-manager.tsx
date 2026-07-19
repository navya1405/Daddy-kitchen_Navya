"use client";

import { ChefHat } from "lucide-react";
import { toast } from "sonner";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";

import type { KitchenDto, KitchenStatus, Market } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { useUpdateAdminKitchenStatus } from "@/hooks/admin/catalog/use-kitchen-mutations";
import { useAdminKitchens } from "@/hooks/admin/catalog/use-kitchens";
import { getErrorMessage } from "@/lib/error";
import { cn } from "@/lib/utils";
import { OutletAvailabilityCard } from "@/components/admin/outlet-availability-card";

type KitchensManagerProps = {
  market: Market;
};

const STATUS_LABELS: Record<KitchenStatus, string> = {
  open: "Open",
  closed: "Closed",
  pre_order_only: "Pre-Order Only",
};

const STATUS_BADGE: Record<KitchenStatus, string> = {
  open: "border-transparent bg-emerald-100 text-emerald-700",
  closed: "border-transparent bg-rose-100 text-rose-700",
  pre_order_only: "border-transparent bg-amber-100 text-amber-800",
};

export function KitchensManager({ market }: KitchensManagerProps) {
  const kitchensQuery = useAdminKitchens(market);
  const updateStatus = useUpdateAdminKitchenStatus(market);

  const kitchens = kitchensQuery.data ?? [];
  const openCount = kitchens.filter((k) => k.status === "open").length;
  const preOrderCount = kitchens.filter(
    (k) => k.status === "pre_order_only",
  ).length;
  const closedCount = kitchens.filter((k) => k.status === "closed").length;

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
          Admin Console
        </p>
        <h1 className="text-2xl font-semibold text-foreground">
          Kitchen Management
        </h1>
        <p className="text-sm text-muted-foreground">
          Toggle kitchen availability for your outlet. Status changes reflect on
          the customer menu within 30 seconds.
        </p>
      </header>

      <OutletAvailabilityCard market={market} />

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard
          label="Open"
          value={openCount}
          tone="bg-emerald-50 text-emerald-700"
        />
        <SummaryCard
          label="Pre-Order Only"
          value={preOrderCount}
          tone="bg-amber-50 text-amber-800"
        />
        <SummaryCard
          label="Closed"
          value={closedCount}
          tone="bg-rose-50 text-rose-700"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ChefHat className="size-4 text-primary" /> Kitchens
          </CardTitle>
          <CardDescription>
            All brand kitchens are seeded per outlet. Switch status to open,
            close, or accept pre-orders only.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {kitchensQuery.isPending ? (
            <KitchensTableShimmer />
          ) : kitchensQuery.isError ? (
            <div className="p-6">
              <PageStatusPanel
                title="Couldn't load kitchens"
                description={
                  kitchensQuery.error instanceof Error
                    ? kitchensQuery.error.message
                    : "We couldn't fetch kitchen availability right now."
                }
                actions={
                  <Button
                    variant="outline"
                    onClick={() => void kitchensQuery.refetch()}
                  >
                    Try again
                  </Button>
                }
              />
            </div>
          ) : kitchens.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No kitchens provisioned for this outlet yet.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kitchen</TableHead>
                  <TableHead>Brand</TableHead>
                  <TableHead className="text-center">Categories</TableHead>
                  <TableHead className="text-center">Menu items</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[200px]">Change status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {kitchens.map((kitchen) => (
                  <KitchenRow
                    key={kitchen.id}
                    kitchen={kitchen}
                    onStatusChange={(status) =>
                      updateStatus.mutate(
                        {
                          id: kitchen.id,
                          data: { status },
                        },
                        {
                          onError: (error) =>
                            toast.error(
                              getErrorMessage(
                                error,
                                "Couldn't update the kitchen status.",
                              ),
                            ),
                        },
                      )
                    }
                    isUpdating={
                      updateStatus.isPending &&
                      updateStatus.variables?.id === kitchen.id
                    }
                  />
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

function KitchensTableShimmer() {
  return (
    <ShimmerTable
      className="overflow-x-auto"
      rows={4}
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Kitchen</TableHead>
            <TableHead>Brand</TableHead>
            <TableHead className="text-center">Categories</TableHead>
            <TableHead className="text-center">Menu items</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-[200px]">Change status</TableHead>
          </TableRow>
        </TableHeader>
      }
      renderCells={() => (
        <>
          <TableCell>
            <Shimmer className="h-4 w-28" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-24" />
          </TableCell>
          <TableCell className="text-center">
            <Shimmer className="mx-auto h-4 w-8" />
          </TableCell>
          <TableCell className="text-center">
            <Shimmer className="mx-auto h-4 w-8" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-5 w-20 rounded-full" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-10 w-[180px] rounded-md" />
          </TableCell>
        </>
      )}
      mobile={
        <div className="overflow-x-auto md:hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kitchen</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead className="text-center">Categories</TableHead>
                <TableHead className="text-center">Menu items</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Change status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 4 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Shimmer className="h-4 w-28" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-24" />
                  </TableCell>
                  <TableCell className="text-center">
                    <Shimmer className="mx-auto h-4 w-8" />
                  </TableCell>
                  <TableCell className="text-center">
                    <Shimmer className="mx-auto h-4 w-8" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-5 w-20 rounded-full" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-10 w-[180px] rounded-md" />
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

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-4">
        <div className="space-y-0.5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <p className="text-2xl font-semibold text-foreground">{value}</p>
        </div>
        <span
          className={cn("rounded-full px-2 py-1 text-xs font-semibold", tone)}
        >
          {label}
        </span>
      </CardContent>
    </Card>
  );
}

function KitchenRow({
  kitchen,
  onStatusChange,
  isUpdating,
}: {
  kitchen: KitchenDto;
  onStatusChange: (status: KitchenStatus) => void;
  isUpdating: boolean;
}) {
  return (
    <TableRow>
      <TableCell className="font-medium">{kitchen.name}</TableCell>
      <TableCell className="text-muted-foreground">
        {kitchen.brandName}
      </TableCell>
      <TableCell className="text-center">{kitchen.categoryCount}</TableCell>
      <TableCell className="text-center">{kitchen.menuItemCount}</TableCell>
      <TableCell>
        <Badge variant="outline" className={STATUS_BADGE[kitchen.status]}>
          {STATUS_LABELS[kitchen.status]}
        </Badge>
      </TableCell>
      <TableCell>
        <Select
          value={kitchen.status}
          onValueChange={(value) => onStatusChange(value as KitchenStatus)}
          disabled={isUpdating}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="pre_order_only">Pre-Order Only</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
      </TableCell>
    </TableRow>
  );
}
