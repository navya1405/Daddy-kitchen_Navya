"use client";

import { MapPin, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type {
  AdminCreateDeliveryZoneInput,
  AdminDeliveryZoneDto,
  AdminDeliveryZoneType,
  Market,
} from "@repo/shared";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import {
  useAdminDeliveryZones,
  useBulkCreatePostalDeliveryZones,
  useCreateAdminDeliveryZone,
  useDeleteAdminDeliveryZone,
  useUpdateAdminDeliveryZone,
} from "@/hooks/admin/use-delivery-zones";
import { useServiceability } from "@/hooks/use-serviceability";
import { getErrorMessage } from "@/lib/error";
import {
  formatPostalCodeInput,
  formatPostalCodeListInput,
} from "@/lib/postal-code";
import { cn } from "@/lib/utils";

type DeliveryZonesManagerProps = {
  market: Market;
  outletCode: string | null;
};

const zoneTypeLabels: Record<AdminDeliveryZoneType, string> = {
  postal_code: "Postal code",
  radius: "Radius",
  polygon: "Polygon",
};

export function DeliveryZonesManager({
  market,
  outletCode,
}: DeliveryZonesManagerProps) {
  const zonesQuery = useAdminDeliveryZones(market);
  const createZone = useCreateAdminDeliveryZone(market);
  const bulkCreate = useBulkCreatePostalDeliveryZones(market);
  const updateZone = useUpdateAdminDeliveryZone(market);
  const deleteZone = useDeleteAdminDeliveryZone(market);
  const serviceability = useServiceability();
  const [type, setType] = useState<AdminDeliveryZoneType>("postal_code");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [radiusKm, setRadiusKm] = useState("");
  const [feeMinor, setFeeMinor] = useState("0");
  const [minimumOrderMinor, setMinimumOrderMinor] = useState("0");
  const [estimatedMinutes, setEstimatedMinutes] = useState("45");
  const [bulkCodes, setBulkCodes] = useState("");
  const [testPostalCode, setTestPostalCode] = useState("");
  const [lastBulkSkipped, setLastBulkSkipped] = useState<string[]>([]);

  const zones = zonesQuery.data ?? [];
  const activeCount = zones.filter((zone) => zone.isActive).length;
  const postalCount = zones.filter((zone) => zone.type === "postal_code").length;
  const radiusCount = zones.filter((zone) => zone.type === "radius").length;

  function buildInput(): AdminCreateDeliveryZoneInput | null {
    const trimmedCode =
      type === "postal_code"
        ? formatPostalCodeInput(code, market).trim()
        : code.trim();
    const trimmedName = name.trim() || trimmedCode;
    const fee = Number(feeMinor);
    const minimum = Number(minimumOrderMinor);
    const eta = estimatedMinutes.trim() ? Number(estimatedMinutes) : null;
    const radius = radiusKm.trim() ? Number(radiusKm) : null;

    if (
      !trimmedCode ||
      !trimmedName ||
      !Number.isInteger(fee) ||
      !Number.isInteger(minimum)
    ) {
      return null;
    }

    if (type === "radius" && (typeof radius !== "number" || radius <= 0)) {
      return null;
    }

    return {
      type,
      code: trimmedCode,
      name: trimmedName,
      radiusKm: type === "radius" ? radius : null,
      feeMinor: fee,
      minimumOrderMinor: minimum,
      estimatedMinutes: eta,
      isActive: true,
    };
  }

  function handleCreateZone() {
    const input = buildInput();
    if (!input) return;

    createZone.mutate(input, {
      onSuccess: () => {
        setCode("");
        setName("");
        setRadiusKm("");
      },
      onError: (error) =>
        toast.error(getErrorMessage(error, "Couldn't create the delivery zone.")),
    });
  }

  function handleBulkCreate() {
    const postalCodes = bulkCodes
      .split(/[\n,;]+/)
      .map((entry) => formatPostalCodeInput(entry, market).trim())
      .filter(Boolean);

    if (!postalCodes.length) return;

    bulkCreate.mutate(
      {
        postalCodes,
        feeMinor: Number(feeMinor) || 0,
        minimumOrderMinor: Number(minimumOrderMinor) || 0,
        estimatedMinutes: estimatedMinutes.trim()
          ? Number(estimatedMinutes)
          : null,
        isActive: true,
      },
      {
        onSuccess: (result) => {
          setBulkCodes("");
          setLastBulkSkipped(result.skippedCodes);
        },
        onError: (error) =>
          toast.error(
            getErrorMessage(error, "Couldn't import the postal codes."),
          ),
      },
    );
  }

  function handleTestPostalCode() {
    const formattedPostalCode = formatPostalCodeInput(
      testPostalCode,
      market,
    ).trim();
    if (!formattedPostalCode) return;
    setTestPostalCode(formattedPostalCode);
    serviceability.mutate({
      outletCode: outletCode ?? undefined,
      postalCode: formattedPostalCode,
    });
  }

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
          Admin Console
        </p>
        <h1 className="text-2xl font-semibold text-foreground">
          Delivery Zones
        </h1>
        <p className="text-sm text-muted-foreground">
          Configure postal codes, radius coverage, delivery fees, minimums, and
          ETAs for your assigned outlet.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Active zones" value={activeCount} />
        <SummaryCard label="Postal codes" value={postalCount} />
        <SummaryCard label="Radius zones" value={radiusCount} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="size-4 text-primary" /> Service areas
            </CardTitle>
            <CardDescription>
              Postal codes are matched exactly after market normalization. Radius
              zones use outlet coordinates and require a radius.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {zonesQuery.isPending ? (
              <DeliveryZonesTableShimmer />
            ) : zonesQuery.isError ? (
              <div className="p-6">
                <PageStatusPanel
                  title="Couldn't load delivery zones"
                  description={
                    zonesQuery.error instanceof Error
                      ? zonesQuery.error.message
                      : "We couldn't fetch delivery zones right now."
                  }
                  actions={
                    <Button variant="outline" onClick={() => zonesQuery.refetch()}>
                      Try again
                    </Button>
                  }
                />
              </div>
            ) : zones.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted-foreground">
                No delivery zones configured yet. Add postal codes or a radius
                zone to enable delivery serviceability.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Zone</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Fee</TableHead>
                    <TableHead>Minimum</TableHead>
                    <TableHead>ETA</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[120px] text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {zones.map((zone) => (
                    <DeliveryZoneRow
                      key={zone.id}
                      zone={zone}
                      isUpdating={
                        updateZone.isPending && updateZone.variables?.id === zone.id
                      }
                      isDeleting={
                        deleteZone.isPending && deleteZone.variables === zone.id
                      }
                      onToggle={() =>
                        updateZone.mutate(
                          {
                            id: zone.id,
                            data: { isActive: !zone.isActive },
                          },
                          {
                            onError: (error) =>
                              toast.error(
                                getErrorMessage(
                                  error,
                                  "Couldn't update the delivery zone.",
                                ),
                              ),
                          },
                        )
                      }
                      onDelete={() =>
                        deleteZone.mutate(zone.id, {
                          onError: (error) =>
                            toast.error(
                              getErrorMessage(
                                error,
                                "Couldn't delete the delivery zone.",
                              ),
                            ),
                        })
                      }
                    />
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add zone</CardTitle>
              <CardDescription>
                Use postal-code rows for delivery coverage. Radius zones are
                useful for quick tests around the outlet pin.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select
                  value={type}
                  onValueChange={(value) => setType(value as AdminDeliveryZoneType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="postal_code">Postal code</SelectItem>
                    <SelectItem value="radius">Radius</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="zoneCode">
                  {type === "postal_code" ? "Postal code" : "Zone code"}
                </Label>
                <Input
                  id="zoneCode"
                  value={code}
                  onChange={(event) =>
                    setCode(
                      type === "postal_code"
                        ? formatPostalCodeInput(event.target.value, market)
                        : event.target.value,
                    )
                  }
                  placeholder={market === "IN" ? "560001" : "SW1A 1AA"}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="zoneName">Name</Label>
                <Input
                  id="zoneName"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Central delivery area"
                />
              </div>
              {type === "radius" ? (
                <div className="space-y-2">
                  <Label htmlFor="radiusKm">Radius km</Label>
                  <Input
                    id="radiusKm"
                    type="number"
                    min="0"
                    step="0.1"
                    value={radiusKm}
                    onChange={(event) => setRadiusKm(event.target.value)}
                  />
                </div>
              ) : null}
              <PricingFields
                feeMinor={feeMinor}
                minimumOrderMinor={minimumOrderMinor}
                estimatedMinutes={estimatedMinutes}
                onFeeMinorChange={setFeeMinor}
                onMinimumOrderMinorChange={setMinimumOrderMinor}
                onEstimatedMinutesChange={setEstimatedMinutes}
              />
              <Button
                type="button"
                className="w-full"
                onClick={handleCreateZone}
                disabled={createZone.isPending || buildInput() === null}
              >
                <Plus className="mr-2 size-4" />
                {createZone.isPending ? "Adding..." : "Add zone"}
              </Button>
              {createZone.isError ? (
                <p className="text-sm text-destructive">
                  {createZone.error.message}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Bulk postal codes</CardTitle>
              <CardDescription>
                Paste one per line or separate with commas. Existing codes are
                skipped.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                value={bulkCodes}
                onChange={(event) =>
                  setBulkCodes(
                    formatPostalCodeListInput(event.target.value, market),
                  )
                }
                rows={5}
                placeholder={
                  market === "IN" ? "560001\n560002" : "SW1A 1AA\nW1A 1AA"
                }
              />
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleBulkCreate}
                disabled={!bulkCodes.trim() || bulkCreate.isPending}
              >
                {bulkCreate.isPending ? "Importing..." : "Import postal codes"}
              </Button>
              {lastBulkSkipped.length ? (
                <p className="text-xs text-muted-foreground">
                  Skipped existing: {lastBulkSkipped.join(", ")}
                </p>
              ) : null}
              {bulkCreate.isError ? (
                <p className="text-sm text-destructive">
                  {bulkCreate.error.message}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Test serviceability</CardTitle>
              <CardDescription>
                Validate a postal code against your assigned outlet before or
                after saving zones.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  value={testPostalCode}
                  onChange={(event) =>
                    setTestPostalCode(
                      formatPostalCodeInput(event.target.value, market),
                    )
                  }
                  placeholder={market === "IN" ? "560001" : "SW1A 1AA"}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleTestPostalCode}
                  disabled={!testPostalCode.trim() || serviceability.isPending}
                >
                  <Search className="size-4" />
                  <span className="sr-only">Test</span>
                </Button>
              </div>
              {outletCode ? (
                <p className="text-xs text-muted-foreground">
                  Testing against outlet {outletCode}.
                </p>
              ) : (
                <p className="text-xs text-destructive">
                  No assigned outlet is available for testing.
                </p>
              )}
              {serviceability.data ? (
                <div
                  className={cn(
                    "rounded-2xl border p-3 text-sm",
                    serviceability.data.serviceable
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                      : "border-destructive/30 bg-destructive/5 text-destructive",
                  )}
                >
                  {serviceability.data.serviceable
                    ? `Serviceable via ${serviceability.data.outlet?.name ?? "this outlet"}.`
                    : (serviceability.data.reason ?? "Not serviceable.")}
                </div>
              ) : null}
              {serviceability.isError ? (
                <p className="text-sm text-destructive">
                  {serviceability.error.message}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

function DeliveryZonesTableShimmer() {
  return (
    <ShimmerTable
      className="overflow-x-auto"
      rows={4}
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Zone</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Fee</TableHead>
            <TableHead>Minimum</TableHead>
            <TableHead>ETA</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-[120px] text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
      }
      renderCells={() => (
        <>
          <TableCell>
            <Shimmer className="h-4 w-24" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-5 w-16 rounded-full" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-14" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-14" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-16" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-5 w-16 rounded-full" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-8 w-20 rounded-md" />
          </TableCell>
        </>
      )}
      mobile={
        <div className="overflow-x-auto md:hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Zone</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Fee</TableHead>
                <TableHead>Minimum</TableHead>
                <TableHead>ETA</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 4 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Shimmer className="h-4 w-24" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-5 w-16 rounded-full" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-14" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-14" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-16" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-5 w-16 rounded-full" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-8 w-20 rounded-md" />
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

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="text-2xl font-semibold text-foreground">{value}</p>
      </CardContent>
    </Card>
  );
}

function PricingFields({
  feeMinor,
  minimumOrderMinor,
  estimatedMinutes,
  onFeeMinorChange,
  onMinimumOrderMinorChange,
  onEstimatedMinutesChange,
}: {
  feeMinor: string;
  minimumOrderMinor: string;
  estimatedMinutes: string;
  onFeeMinorChange: (value: string) => void;
  onMinimumOrderMinorChange: (value: string) => void;
  onEstimatedMinutesChange: (value: string) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
      <div className="space-y-2">
        <Label htmlFor="feeMinor">Fee minor units</Label>
        <Input
          id="feeMinor"
          type="number"
          min="0"
          value={feeMinor}
          onChange={(event) => onFeeMinorChange(event.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="minimumOrderMinor">Minimum minor units</Label>
        <Input
          id="minimumOrderMinor"
          type="number"
          min="0"
          value={minimumOrderMinor}
          onChange={(event) => onMinimumOrderMinorChange(event.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="estimatedMinutes">ETA minutes</Label>
        <Input
          id="estimatedMinutes"
          type="number"
          min="1"
          value={estimatedMinutes}
          onChange={(event) => onEstimatedMinutesChange(event.target.value)}
        />
      </div>
    </div>
  );
}

function DeliveryZoneRow({
  zone,
  isUpdating,
  isDeleting,
  onToggle,
  onDelete,
}: {
  zone: AdminDeliveryZoneDto;
  isUpdating: boolean;
  isDeleting: boolean;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <TableRow>
      <TableCell>
        <p className="font-medium text-foreground">{zone.name}</p>
        <p className="text-xs text-muted-foreground">
          {zone.code}
          {zone.radiusKm ? ` · ${zone.radiusKm} km` : ""}
        </p>
      </TableCell>
      <TableCell>{zoneTypeLabels[zone.type]}</TableCell>
      <TableCell>{zone.feeMinor}</TableCell>
      <TableCell>{zone.minimumOrderMinor}</TableCell>
      <TableCell>{zone.estimatedMinutes ?? "-"}</TableCell>
      <TableCell>
        <Badge
          variant="outline"
          className={cn(
            "border-transparent",
            zone.isActive
              ? "bg-emerald-100 text-emerald-700"
              : "bg-muted text-muted-foreground",
          )}
        >
          {zone.isActive ? "Active" : "Inactive"}
        </Badge>
      </TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onToggle}
            disabled={isUpdating || isDeleting}
          >
            {zone.isActive ? "Disable" : "Enable"}
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="destructive"
            onClick={onDelete}
            disabled={isDeleting || isUpdating}
          >
            <Trash2 className="size-4" />
            <span className="sr-only">Delete {zone.name}</span>
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
