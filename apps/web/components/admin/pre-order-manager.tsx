"use client";

import { useMemo, useState } from "react";
import { Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";

import type {
  AdminPreOrderSlotDto,
  AdminPreOrderSlotItemDto,
  KitchenDto,
  Market,
  MenuItemDto,
  PreOrderDepositType,
  PreOrderMode,
} from "@repo/shared";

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
  depositType: PreOrderDepositType | "none";
  depositValueMajor: string;
  depositPercent: string;
  isActive: boolean;
};

const emptySlotForm: SlotFormState = {
  code: "",
  name: "",
  fulfillmentDate: "",
  orderCutoffAt: "",
  amendmentCutoffAt: "",
  cancellationWindowHours: "",
  advanceCapacity: "",
  payLaterCapacity: "",
  isActive: true,
};

const emptySlotItemForm: SlotItemFormState = {
  menuItemId: "",
  mode: "both",
  depositType: "none",
  depositValueMajor: "",
  depositPercent: "",
  isActive: true,
};

export function PreOrderManager({ market }: PreOrderManagerProps) {
  const [selectedKitchenId, setSelectedKitchenId] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState("");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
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

  const bookableMenuItems = useMemo(
    () =>
      menuItems.filter(
        (item) => item.isPreOrderOnly || item.preOrderMode !== null,
      ),
    [menuItems],
  );

  async function handleCreateSlot(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    try {
      const slot = await createSlot.mutateAsync({
        kitchenId: selectedKitchenId === "all" ? null : selectedKitchenId,
        code: slotForm.code,
        name: slotForm.name,
        fulfillmentDate: slotForm.fulfillmentDate,
        orderCutoffAt: toIsoOrNull(slotForm.orderCutoffAt),
        amendmentCutoffAt: toIsoOrNull(slotForm.amendmentCutoffAt),
        cancellationWindowHours: toOptionalInt(
          slotForm.cancellationWindowHours,
        ),
        advanceCapacity: toOptionalInt(slotForm.advanceCapacity),
        payLaterCapacity: toOptionalInt(slotForm.payLaterCapacity),
        isActive: slotForm.isActive,
      });
      setSlotForm(emptySlotForm);
      setSelectedSlotId(slot.id);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Couldn't save slot.",
      );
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
    }
  }

  async function handleAddSlotItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSlot) return;
    setError(null);

    try {
      await createSlotItem.mutateAsync({
        slotId: selectedSlot.id,
        data: buildSlotItemPayload(slotItemForm),
      });
      setSlotItemForm(emptySlotItemForm);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Couldn't add slot item.",
      );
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
    }
  }

  if (kitchensQuery.isPending) {
    return <LoadingState label="Loading preorder configuration…" />;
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
      <header className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
          Admin Console
        </p>
        <h1 className="text-2xl font-semibold text-foreground">
          Pre-Order Configuration
        </h1>
        <p className="text-sm text-muted-foreground">
          Configure fulfilment slots, booking capacities, cutoffs, and eligible
          menu items.
        </p>
      </header>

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
                <LoadingState label="Loading slots…" />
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
              menuItems={bookableMenuItems}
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
                  })
              }
            />
          ) : null}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Create Slot</CardTitle>
          </CardHeader>
          <CardContent>
            <SlotForm
              form={slotForm}
              setForm={setSlotForm}
              isSubmitting={createSlot.isPending}
              onSubmit={handleCreateSlot}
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
  onSubmit,
}: {
  form: SlotFormState;
  setForm: (next: SlotFormState) => void;
  isSubmitting: boolean;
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
          label="Order cutoff"
          type="datetime-local"
          value={form.orderCutoffAt}
          onChange={(orderCutoffAt) => setForm({ ...form, orderCutoffAt })}
        />
        <TextField
          label="Amendment cutoff"
          type="datetime-local"
          value={form.amendmentCutoffAt}
          onChange={(amendmentCutoffAt) =>
            setForm({ ...form, amendmentCutoffAt })
          }
        />
        <TextField
          label="Cancellation window hours"
          type="number"
          value={form.cancellationWindowHours}
          onChange={(cancellationWindowHours) =>
            setForm({ ...form, cancellationWindowHours })
          }
        />
        <TextField
          label="Advance capacity"
          type="number"
          value={form.advanceCapacity}
          onChange={(advanceCapacity) => setForm({ ...form, advanceCapacity })}
        />
        <TextField
          label="Pay-later capacity"
          type="number"
          value={form.payLaterCapacity}
          onChange={(payLaterCapacity) =>
            setForm({ ...form, payLaterCapacity })
          }
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Switch
          checked={form.isActive}
          onCheckedChange={(isActive) => setForm({ ...form, isActive })}
        />
        Active slot
      </label>
      <Button type="submit" disabled={isSubmitting} className="w-full gap-1">
        <Plus className="size-4" /> Create slot
      </Button>
    </form>
  );
}

function SlotCard({
  slot,
  kitchens,
  selected,
  isMutating,
  onSelect,
  onToggleActive,
  onDeactivate,
}: {
  slot: AdminPreOrderSlotDto;
  kitchens: KitchenDto[];
  selected: boolean;
  isMutating: boolean;
  onSelect: () => void;
  onToggleActive: () => void;
  onDeactivate: () => void;
}) {
  const kitchenName =
    slot.kitchenName ??
    kitchens.find((kitchen) => kitchen.id === slot.kitchenId)?.name;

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
            <Badge
              variant="outline"
              className={slot.isActive ? "text-emerald-700" : "text-rose-700"}
            >
              {slot.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {slot.fulfillmentDate}{" "}
            {kitchenName ? `• ${kitchenName}` : "• All kitchens"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Advance cap: {slot.advanceCapacity ?? "Unlimited"} · Pay-later cap:{" "}
            {slot.payLaterCapacity ?? "Unlimited"} · Items: {slot.itemCount}
          </p>
        </button>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleActive}
            disabled={isMutating}
          >
            {slot.isActive ? "Disable" : "Enable"}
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
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Slot Items — {slot.name}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          onSubmit={onSubmit}
          className="grid gap-3 rounded-2xl border border-border bg-surface-warm/50 p-4 md:grid-cols-6"
        >
          <div className="space-y-1.5 md:col-span-2">
            <Label>Menu item</Label>
            <Select
              value={form.menuItemId}
              onValueChange={(menuItemId) => setForm({ ...form, menuItemId })}
              disabled={isMenuLoading || menuItems.length === 0}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={isMenuLoading ? "Loading items…" : "Select item"}
                />
              </SelectTrigger>
              <SelectContent>
                {menuItems.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Mode</Label>
            <ModeSelect
              value={form.mode}
              onChange={(mode) => setForm({ ...form, mode })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Deposit</Label>
            <Select
              value={form.depositType}
              onValueChange={(depositType) =>
                setForm({
                  ...form,
                  depositType: depositType as SlotItemFormState["depositType"],
                })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                <SelectItem value="fixed_amount">Fixed</SelectItem>
                <SelectItem value="percentage">Percent</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <TextField
            label="Amount"
            type="number"
            value={form.depositValueMajor}
            onChange={(depositValueMajor) =>
              setForm({ ...form, depositValueMajor })
            }
          />
          <TextField
            label="Percent"
            type="number"
            value={form.depositPercent}
            onChange={(depositPercent) => setForm({ ...form, depositPercent })}
          />
          <div className="flex items-end md:col-span-6">
            <Button
              type="submit"
              disabled={isSubmitting || !form.menuItemId}
              className="gap-1"
            >
              <Plus className="size-4" /> Add item
            </Button>
          </div>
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

function TextField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input
        type={type}
        value={value}
        required={required}
        min={type === "number" ? 0 : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function ModeSelect({
  value,
  onChange,
}: {
  value: PreOrderMode;
  onChange: (value: PreOrderMode) => void;
}) {
  return (
    <Select
      value={value}
      onValueChange={(mode) => onChange(mode as PreOrderMode)}
    >
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="advance">Advance</SelectItem>
        <SelectItem value="pay_later">Pay later</SelectItem>
        <SelectItem value="both">Both</SelectItem>
      </SelectContent>
    </Select>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" /> {label}
    </div>
  );
}

function toIsoOrNull(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

function toOptionalInt(value: string): number | null {
  return value.trim() ? Number.parseInt(value, 10) : null;
}

function buildSlotItemPayload(form: SlotItemFormState) {
  const depositType = form.depositType === "none" ? null : form.depositType;
  return {
    menuItemId: form.menuItemId,
    mode: form.mode,
    depositType,
    depositValueMinor:
      depositType === "fixed_amount" && form.depositValueMajor.trim()
        ? Math.round(Number.parseFloat(form.depositValueMajor) * 100)
        : null,
    depositBasisPoints:
      depositType === "percentage" && form.depositPercent.trim()
        ? Math.round(Number.parseFloat(form.depositPercent) * 100)
        : null,
    isActive: form.isActive,
  };
}

function modeLabel(mode: PreOrderMode): string {
  if (mode === "both") return "Advance + pay later";
  if (mode === "advance") return "Advance";
  return "Pay later";
}

function depositLabel(item: AdminPreOrderSlotItemDto): string {
  if (item.depositType === "fixed_amount") {
    return item.depositValueMinor == null
      ? "Fixed"
      : `${(item.depositValueMinor / 100).toFixed(2)}`;
  }
  if (item.depositType === "percentage") {
    return item.depositBasisPoints == null
      ? "Percentage"
      : `${(item.depositBasisPoints / 100).toFixed(2)}%`;
  }
  return "None";
}
