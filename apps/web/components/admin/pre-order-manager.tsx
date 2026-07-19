"use client";

import { useState } from "react";
import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerStack } from "@/components/shared/skeletons/shimmer-table";

import type {
  AdminPreOrderSlotDto,
  AdminPreOrderSlotItemDto,
  KitchenDto,
  Market,
  MenuItemDto,
  PreOrderCatalogAvailability,
  PreOrderMode,
} from "@repo/shared";

import {
  CatalogAvailabilityField,
  DepositFields,
  MenuItemSearchSelect,
  PreOrderModeSelect,
  TextField,
} from "@/components/admin/preorder/form-fields";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  buildDepositPayload,
  capacityLabel,
  depositLabel,
  emptyDeposit,
  modeLabel,
  slotBookingStatus,
  slotDateTimeLabel,
  toIsoOrNull,
  toOptionalInt,
  type DepositFormState,
  type SlotBookingStatus,
} from "@/lib/preorder";
import { getErrorMessage } from "@/lib/error";
import { useAdminKitchens } from "@/hooks/admin/catalog/use-kitchens";
import { useAdminMenuItems } from "@/hooks/admin/catalog/use-menu-items";
import {
  useAdminPreOrderSlots,
  useCreateAdminPreOrderSlot,
  useCreateAdminPreOrderSlotItem,
  useDeactivateAdminPreOrderSlot,
  useDeactivateAdminPreOrderSlotItem,
  useUpdateAdminPreOrderSlot,
  useUpdateAdminPreOrderSlotItem,
} from "@/hooks/admin/preorder/use-preorder-slots";
import { cn } from "@/lib/utils";

type PreOrderManagerProps = {
  market: Market;
};

type SlotFormState = {
  code: string;
  name: string;
  fulfillmentDate: string;
  slotTime: string;
  orderCutoffAt: string;
  amendmentCutoffAt: string;
  cancellationWindowHours: string;
  advanceCapacity: string;
  payLaterCapacity: string;
  isActive: boolean;
};

type SlotItemFormState = {
  menuItemId: string;
  mode: PreOrderMode;
  deposit: DepositFormState;
  catalogAvailability: PreOrderCatalogAvailability;
  isActive: boolean;
};

const emptySlotForm: SlotFormState = {
  code: "",
  name: "",
  fulfillmentDate: "",
  slotTime: "",
  orderCutoffAt: "",
  amendmentCutoffAt: "",
  cancellationWindowHours: "",
  advanceCapacity: "",
  payLaterCapacity: "",
  isActive: true,
};

/** Datetime-local input wants "YYYY-MM-DDTHH:mm"; trim the ISO seconds/zone. */
function isoToLocalInput(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function slotFormFromDto(slot: AdminPreOrderSlotDto): SlotFormState {
  const toText = (value: number | null) =>
    value == null ? "" : value.toString();
  return {
    code: slot.code,
    name: slot.name,
    fulfillmentDate: slot.fulfillmentDate,
    slotTime: slot.slotTime ?? "",
    orderCutoffAt: isoToLocalInput(slot.orderCutoffAt),
    amendmentCutoffAt: isoToLocalInput(slot.amendmentCutoffAt),
    cancellationWindowHours: toText(slot.cancellationWindowHours),
    advanceCapacity: toText(slot.advanceCapacity),
    payLaterCapacity: toText(slot.payLaterCapacity),
    isActive: slot.isActive,
  };
}

const emptySlotItemForm: SlotItemFormState = {
  menuItemId: "",
  mode: "both",
  deposit: emptyDeposit,
  catalogAvailability: "preorder_and_delivery",
  isActive: true,
};

export function PreOrderManager({ market }: PreOrderManagerProps) {
  const [selectedKitchenId, setSelectedKitchenId] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState("");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [slotForm, setSlotForm] = useState<SlotFormState>(emptySlotForm);
  const [slotItemForm, setSlotItemForm] =
    useState<SlotItemFormState>(emptySlotItemForm);
  const [error, setError] = useState<string | null>(null);

  const kitchensQuery = useAdminKitchens(market);
  const kitchens = kitchensQuery.data ?? [];
  const menuItemsQuery = useAdminMenuItems(market, {
    kitchenId: selectedKitchenId === "all" ? undefined : selectedKitchenId,
    status: "active",
  });
  const menuItems = menuItemsQuery.data ?? [];
  const slotsQuery = useAdminPreOrderSlots(market, {
    kitchenId: selectedKitchenId === "all" ? undefined : selectedKitchenId,
    date: dateFilter || undefined,
    includeInactive,
  });
  const slots = slotsQuery.data ?? [];
  const selectedSlot =
    slots.find((slot) => slot.id === selectedSlotId) ?? slots[0] ?? null;

  const createSlot = useCreateAdminPreOrderSlot(market);
  const updateSlot = useUpdateAdminPreOrderSlot(market);
  const deactivateSlot = useDeactivateAdminPreOrderSlot(market);
  const createSlotItem = useCreateAdminPreOrderSlotItem(market);
  const updateSlotItem = useUpdateAdminPreOrderSlotItem(market);
  const deactivateSlotItem = useDeactivateAdminPreOrderSlotItem(market);

  function resetSlotForm() {
    setEditingSlotId(null);
    setSlotForm(emptySlotForm);
  }

  function startEditingSlot(slot: AdminPreOrderSlotDto) {
    setEditingSlotId(slot.id);
    setSlotForm(slotFormFromDto(slot));
  }

  async function handleSubmitSlot(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    // Slot fields shared by create and update. slotTime is null when blank.
    const fields = {
      code: slotForm.code,
      name: slotForm.name,
      fulfillmentDate: slotForm.fulfillmentDate,
      slotTime: slotForm.slotTime || null,
      orderCutoffAt: toIsoOrNull(slotForm.orderCutoffAt),
      amendmentCutoffAt: toIsoOrNull(slotForm.amendmentCutoffAt),
      cancellationWindowHours: toOptionalInt(slotForm.cancellationWindowHours),
      advanceCapacity: toOptionalInt(slotForm.advanceCapacity),
      payLaterCapacity: toOptionalInt(slotForm.payLaterCapacity),
      isActive: slotForm.isActive,
    };

    try {
      if (editingSlotId) {
        await updateSlot.mutateAsync({ slotId: editingSlotId, data: fields });
      } else {
        const slot = await createSlot.mutateAsync({
          ...fields,
          kitchenId: selectedKitchenId === "all" ? null : selectedKitchenId,
        });
        setSelectedSlotId(slot.id);
      }
      resetSlotForm();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Couldn't save slot.",
      );
      toast.error(getErrorMessage(caught, "Couldn't save slot."));
    }
  }

  async function handleUpdateSlot(slot: AdminPreOrderSlotDto) {
    setError(null);
    try {
      await updateSlot.mutateAsync({
        slotId: slot.id,
        data: { isActive: !slot.isActive },
      });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Couldn't update slot.",
      );
      toast.error(getErrorMessage(caught, "Couldn't update slot."));
    }
  }

  async function handleAddSlotItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSlot) return;
    setError(null);

    try {
      await createSlotItem.mutateAsync({
        slotId: selectedSlot.id,
        data: {
          menuItemId: slotItemForm.menuItemId,
          mode: slotItemForm.mode,
          ...buildDepositPayload(slotItemForm.deposit),
          catalogAvailability: slotItemForm.catalogAvailability,
          isActive: slotItemForm.isActive,
        },
      });
      setSlotItemForm(emptySlotItemForm);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Couldn't add slot item.",
      );
      toast.error(getErrorMessage(caught, "Couldn't add slot item."));
    }
  }

  async function handleUpdateSlotItem(
    slot: AdminPreOrderSlotDto,
    item: AdminPreOrderSlotItemDto,
    data: { isActive: boolean },
  ) {
    setError(null);
    try {
      await updateSlotItem.mutateAsync({
        slotId: slot.id,
        itemId: item.id,
        data,
      });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Couldn't update item.",
      );
      toast.error(getErrorMessage(caught, "Couldn't update item."));
    }
  }

  if (kitchensQuery.isPending) {
    return <PreOrderKitchensShimmer />;
  }

  if (kitchensQuery.isError) {
    return (
      <PageStatusPanel
        title="Couldn't load kitchens"
        description="Pre-order configuration needs the outlet kitchen list."
        actions={
          <Button
            variant="outline"
            onClick={() => void kitchensQuery.refetch()}
          >
            Try again
          </Button>
        }
      />
    );
  }

  return (
    <section className="space-y-6">
      {error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Filters</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-[1fr_12rem_auto]">
              <div className="space-y-1.5">
                <Label>Kitchen</Label>
                <Select
                  value={selectedKitchenId}
                  onValueChange={(value) => {
                    setSelectedKitchenId(value);
                    setSelectedSlotId(null);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All kitchens</SelectItem>
                    {kitchens.map((kitchen) => (
                      <SelectItem key={kitchen.id} value={kitchen.id}>
                        {kitchen.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={dateFilter}
                  onChange={(event) => setDateFilter(event.target.value)}
                />
              </div>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <Switch
                  checked={includeInactive}
                  onCheckedChange={setIncludeInactive}
                />
                Include inactive
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle className="text-base">Slots</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void slotsQuery.refetch()}
                className="gap-1"
              >
                <RefreshCw className="size-3.5" /> Refresh
              </Button>
            </CardHeader>
            <CardContent>
              {slotsQuery.isPending ? (
                <PreOrderSlotsShimmer />
              ) : slots.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  No pre-order slots match the current filters.
                </div>
              ) : (
                <div className="grid gap-3">
                  {slots.map((slot) => (
                    <SlotCard
                      key={slot.id}
                      slot={slot}
                      kitchens={kitchens}
                      selected={selectedSlot?.id === slot.id}
                      isMutating={
                        updateSlot.isPending || deactivateSlot.isPending
                      }
                      onSelect={() => setSelectedSlotId(slot.id)}
                      onEdit={() => startEditingSlot(slot)}
                      onToggleActive={() => void handleUpdateSlot(slot)}
                      onDeactivate={() =>
                        void deactivateSlot
                          .mutateAsync(slot.id)
                          .catch((caught) => {
                            setError(
                              caught instanceof Error
                                ? caught.message
                                : "Couldn't deactivate slot.",
                            );
                            toast.error(
                              getErrorMessage(
                                caught,
                                "Couldn't deactivate slot.",
                              ),
                            );
                          })
                      }
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {selectedSlot ? (
            <SlotItemsCard
              slot={selectedSlot}
              menuItems={menuItems}
              form={slotItemForm}
              setForm={setSlotItemForm}
              isMenuLoading={menuItemsQuery.isPending}
              isSubmitting={createSlotItem.isPending}
              isMutating={
                updateSlotItem.isPending || deactivateSlotItem.isPending
              }
              onSubmit={handleAddSlotItem}
              onToggleItem={(item) =>
                void handleUpdateSlotItem(selectedSlot, item, {
                  isActive: !item.isActive,
                })
              }
              onDeactivateItem={(item) =>
                void deactivateSlotItem
                  .mutateAsync({ slotId: selectedSlot.id, itemId: item.id })
                  .catch((caught) => {
                    setError(
                      caught instanceof Error
                        ? caught.message
                        : "Couldn't deactivate item.",
                    );
                    toast.error(
                      getErrorMessage(caught, "Couldn't deactivate item."),
                    );
                  })
              }
            />
          ) : null}
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">
              {editingSlotId ? "Edit slot" : "Create slot"}
            </CardTitle>
            {editingSlotId ? (
              <Button variant="ghost" size="sm" onClick={resetSlotForm}>
                Cancel
              </Button>
            ) : null}
          </CardHeader>
          <CardContent>
            <SlotForm
              form={slotForm}
              setForm={setSlotForm}
              isSubmitting={createSlot.isPending || updateSlot.isPending}
              isEditing={Boolean(editingSlotId)}
              onSubmit={handleSubmitSlot}
            />
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function SlotForm({
  form,
  setForm,
  isSubmitting,
  isEditing,
  onSubmit,
}: {
  form: SlotFormState;
  setForm: (next: SlotFormState) => void;
  isSubmitting: boolean;
  isEditing: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <TextField
          label="Code"
          value={form.code}
          onChange={(code) => setForm({ ...form, code })}
          required
        />
        <TextField
          label="Name"
          value={form.name}
          onChange={(name) => setForm({ ...form, name })}
          required
        />
        <TextField
          label="Fulfilment date"
          type="date"
          value={form.fulfillmentDate}
          onChange={(fulfillmentDate) => setForm({ ...form, fulfillmentDate })}
          required
        />
        <TextField
          label="Fulfilment time"
          type="time"
          value={form.slotTime}
          onChange={(slotTime) => setForm({ ...form, slotTime })}
        />
      </div>
      <details className="rounded-2xl border border-border bg-muted/30 p-3">
        <summary className="cursor-pointer text-sm font-medium text-foreground">
          Advanced slot overrides
          <span className="ml-2 font-normal text-muted-foreground">
            cutoffs and capacities
          </span>
        </summary>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <TextField
            label="Order cutoff"
            type="datetime-local"
            placeholder="No cutoff"
            description="Blank = customers can book until the slot closes manually."
            value={form.orderCutoffAt}
            onChange={(orderCutoffAt) => setForm({ ...form, orderCutoffAt })}
          />
          <TextField
            label="Amendment cutoff"
            type="datetime-local"
            placeholder="No cutoff"
            description="Blank = no amendment cutoff is set."
            value={form.amendmentCutoffAt}
            onChange={(amendmentCutoffAt) =>
              setForm({ ...form, amendmentCutoffAt })
            }
          />
          <TextField
            label="Cancellation window hours"
            type="number"
            placeholder="Free cancellation anytime"
            description="Blank = no non-refundable window; paid advance amounts remain refundable when customers cancel."
            value={form.cancellationWindowHours}
            onChange={(cancellationWindowHours) =>
              setForm({ ...form, cancellationWindowHours })
            }
          />
          <TextField
            label="Advance capacity"
            type="number"
            placeholder="Unlimited"
            description="Blank = unlimited advance bookings."
            value={form.advanceCapacity}
            onChange={(advanceCapacity) => setForm({ ...form, advanceCapacity })}
          />
          <TextField
            label="Pay-later capacity"
            type="number"
            placeholder="Unlimited"
            description="Blank = unlimited pay-later bookings."
            value={form.payLaterCapacity}
            onChange={(payLaterCapacity) =>
              setForm({ ...form, payLaterCapacity })
            }
          />
        </div>
      </details>
      <label className="flex items-center gap-2 text-sm">
        <Switch
          checked={form.isActive}
          onCheckedChange={(isActive) => setForm({ ...form, isActive })}
        />
        Active slot
      </label>
      <Button type="submit" disabled={isSubmitting} className="w-full gap-1">
        <Plus className="size-4" /> {isEditing ? "Save slot" : "Create slot"}
      </Button>
    </form>
  );
}

const STATUS_BADGE: Record<SlotBookingStatus, { label: string; className: string }> =
  {
    open: { label: "Open", className: "text-emerald-700" },
    closed: { label: "Closed (cutoff passed)", className: "text-amber-700" },
    paused: { label: "Paused", className: "text-rose-700" },
  };

function SlotStatusBadge({ status }: { status: SlotBookingStatus }) {
  const { label, className } = STATUS_BADGE[status];
  return (
    <Badge variant="outline" className={className}>
      {label}
    </Badge>
  );
}

/** Per-mode booking breakdown tile for the slot detail card. */
function BookingBreakdown({
  label,
  booked,
  capacity,
  remaining,
}: {
  label: string;
  booked: number;
  capacity: number | null;
  remaining: number | null;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface-warm/40 p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold text-foreground">
        {booked}
        <span className="text-sm font-normal text-muted-foreground">
          {capacity == null ? " booked" : ` / ${capacity}`}
        </span>
      </p>
      <p className="text-xs text-muted-foreground">
        {capacity == null
          ? "Unlimited capacity"
          : `${remaining ?? 0} remaining`}
      </p>
    </div>
  );
}

function PreOrderKitchensShimmer() {
  return (
    <section className="space-y-6" aria-hidden>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-4">
          <Shimmer className="h-40 rounded-lg" />
          <PreOrderSlotsShimmer />
        </div>
        <Shimmer className="h-64 rounded-lg" />
      </div>
    </section>
  );
}

function PreOrderSlotsShimmer() {
  return (
    <ShimmerStack
      className="grid gap-3"
      rows={4}
      renderRow={() => (
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Shimmer className="h-5 w-32" />
                <Shimmer className="h-5 w-16 rounded-full" />
                <Shimmer className="h-5 w-20 rounded-full" />
              </div>
              <Shimmer className="h-3 w-48" />
              <Shimmer className="h-3 w-56" />
            </div>
            <div className="flex gap-2">
              <Shimmer className="h-8 w-16 rounded-md" />
              <Shimmer className="h-8 w-20 rounded-md" />
            </div>
          </div>
        </div>
      )}
    />
  );
}

function SlotCard({
  slot,
  kitchens,
  selected,
  isMutating,
  onSelect,
  onEdit,
  onToggleActive,
  onDeactivate,
}: {
  slot: AdminPreOrderSlotDto;
  kitchens: KitchenDto[];
  selected: boolean;
  isMutating: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onToggleActive: () => void;
  onDeactivate: () => void;
}) {
  const kitchenName =
    slot.kitchenName ??
    kitchens.find((kitchen) => kitchen.id === slot.kitchenId)?.name;
  const status = slotBookingStatus(slot);

  return (
    <div
      className={cn(
        "rounded-2xl border bg-card p-4 transition-colors",
        selected ? "border-primary ring-2 ring-primary/15" : "border-border",
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <button type="button" onClick={onSelect} className="text-left">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-foreground">{slot.name}</h3>
            <Badge variant="outline">{slot.code}</Badge>
            <SlotStatusBadge status={status} />
            {slot.templateId ? (
              <Badge variant="outline" className="text-muted-foreground">
                Templated
              </Badge>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {slotDateTimeLabel(slot)}{" "}
            {kitchenName ? `• ${kitchenName}` : "• All kitchens"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Advance:{" "}
            {capacityLabel(
              slot.advanceBooked,
              slot.advanceCapacity,
              slot.remainingAdvanceSlots,
            )}{" "}
            · Pay-later:{" "}
            {capacityLabel(
              slot.payLaterBooked,
              slot.payLaterCapacity,
              slot.remainingPayLaterSlots,
            )}{" "}
            · Items: {slot.itemCount}
          </p>
        </button>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleActive}
            disabled={isMutating}
          >
            {slot.isActive ? "Pause" : "Resume"}
          </Button>
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil className="size-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onDeactivate}
            disabled={isMutating}
            className="text-destructive"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function SlotItemsCard({
  slot,
  menuItems,
  form,
  setForm,
  isMenuLoading,
  isSubmitting,
  isMutating,
  onSubmit,
  onToggleItem,
  onDeactivateItem,
}: {
  slot: AdminPreOrderSlotDto;
  menuItems: MenuItemDto[];
  form: SlotItemFormState;
  setForm: (next: SlotItemFormState) => void;
  isMenuLoading: boolean;
  isSubmitting: boolean;
  isMutating: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onToggleItem: (item: AdminPreOrderSlotItemDto) => void;
  onDeactivateItem: (item: AdminPreOrderSlotItemDto) => void;
}) {
  // Exclude items already configured on the slot from the picker.
  const configuredIds = new Set(slot.items.map((item) => item.menuItemId));
  const availableItems = menuItems.filter(
    (item) => !configuredIds.has(item.id),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Slot Items — {slot.name}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <BookingBreakdown
            label="Advance"
            booked={slot.advanceBooked}
            capacity={slot.advanceCapacity}
            remaining={slot.remainingAdvanceSlots}
          />
          <BookingBreakdown
            label="Pay later"
            booked={slot.payLaterBooked}
            capacity={slot.payLaterCapacity}
            remaining={slot.remainingPayLaterSlots}
          />
        </div>

        <form
          onSubmit={onSubmit}
          className="space-y-3 rounded-2xl border border-border bg-surface-warm/50 p-4"
        >
          <div className="space-y-1.5">
            <Label>Menu item</Label>
            <MenuItemSearchSelect
              items={availableItems}
              value={form.menuItemId}
              onChange={(menuItemId) => setForm({ ...form, menuItemId })}
              disabled={isMenuLoading}
              emptyHint={
                isMenuLoading ? "Loading items…" : "No items available to add."
              }
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Mode</Label>
              <PreOrderModeSelect
                value={form.mode}
                onChange={(mode) => setForm({ ...form, mode })}
              />
            </div>
            <DepositFields
              value={form.deposit}
              onChange={(deposit) => setForm({ ...form, deposit })}
            />
            <CatalogAvailabilityField
              value={form.catalogAvailability}
              onChange={(catalogAvailability) =>
                setForm({ ...form, catalogAvailability })
              }
            />
          </div>
          <Button
            type="submit"
            disabled={isSubmitting || !form.menuItemId}
            className="gap-1"
          >
            <Plus className="size-4" /> Add item
          </Button>
        </form>

        {slot.items.length === 0 ? (
          <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No menu items configured for this slot yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Deposit</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {slot.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.menuItemName}
                    </TableCell>
                    <TableCell>{modeLabel(item.mode)}</TableCell>
                    <TableCell>{depositLabel(item)}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          item.isActive ? "text-emerald-700" : "text-rose-700"
                        }
                      >
                        {item.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isMutating}
                          onClick={() => onToggleItem(item)}
                        >
                          {item.isActive ? "Disable" : "Enable"}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isMutating}
                          className="text-destructive"
                          onClick={() => onDeactivateItem(item)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
