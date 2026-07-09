"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerStack, ShimmerTable } from "@/components/shared/skeletons/shimmer-table";

import type {
  KitchenDto,
  Market,
  MenuItemDto,
  MenuItemStatusFilter,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { CategoriesManager } from "@/components/admin/categories-manager";
import {
  MenuItemForm,
  type MenuItemFormPayload,
} from "@/components/admin/menu-item-form";
import { MenuItemStatusBadges } from "@/components/admin/menu-item-status-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminKitchenCategories } from "@/hooks/admin/catalog/use-categories";
import { useAdminKitchens } from "@/hooks/admin/catalog/use-kitchens";
import {
  useAdminMenuItems,
  useCreateAdminMenuItem,
  useDeleteAdminMenuItem,
  useUpdateAdminMenuItem,
  useUpdateAdminMenuItemPrice,
  useUpdateAdminMenuItemStatus,
} from "@/hooks/admin/catalog/use-menu-items";
import { useMediaUpload } from "@/hooks/admin/media/use-media-upload";
import { getErrorMessage } from "@/lib/error";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  deleteAdminMediaAsset,
  deleteAdminMediaAssetByUrl,
} from "@/services/admin/media.service";

type MenuManagerProps = {
  market: Market;
};

const STATUS_FILTERS: Array<{ label: string; value: MenuItemStatusFilter }> = [
  { label: "All Items", value: "all" },
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
  { label: "Pre-Order Only", value: "pre_order_only" },
];

type EditState =
  | { mode: "create"; kitchenId: string }
  | { mode: "edit"; item: MenuItemDto; kitchenId: string }
  | null;

export function MenuManager({ market }: MenuManagerProps) {
  const [selectedKitchenId, setSelectedKitchenId] = useState<string | null>(
    null,
  );
  const [statusFilter, setStatusFilter] = useState<MenuItemStatusFilter>("all");
  const [search, setSearch] = useState("");
  const [editState, setEditState] = useState<EditState>(null);
  const [priceEdit, setPriceEdit] = useState<MenuItemDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MenuItemDto | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const currency = marketDefaults[market].currency;
  const locale = marketDefaults[market].locale;

  const kitchensQuery = useAdminKitchens(market);
  const kitchens = useMemo(
    () => kitchensQuery.data ?? [],
    [kitchensQuery.data],
  );

  const activeKitchenId = selectedKitchenId ?? kitchens[0]?.id ?? null;
  const activeKitchen = useMemo(
    () => kitchens.find((k) => k.id === activeKitchenId) ?? null,
    [kitchens, activeKitchenId],
  );

  const categoriesQuery = useAdminKitchenCategories(market, activeKitchenId);
  const categories = categoriesQuery.data ?? [];

  const menuItemsQuery = useAdminMenuItems(market, {
    kitchenId: activeKitchenId ?? undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
    search: search.trim() ? search.trim() : undefined,
  });
  const menuItems = menuItemsQuery.data ?? [];

  const createMenuItem = useCreateAdminMenuItem(market);
  const updateMenuItem = useUpdateAdminMenuItem(market);
  const updateMenuItemPrice = useUpdateAdminMenuItemPrice(market);
  const updateMenuItemStatus = useUpdateAdminMenuItemStatus(market);
  const deleteMenuItem = useDeleteAdminMenuItem(market);
  const menuItemImageUpload = useMediaUpload("menu_item_image", market);

  function closeEditDialog() {
    setFormError(null);
    menuItemImageUpload.reset();
    setEditState(null);
  }

  async function handleSubmitForm(payload: MenuItemFormPayload) {
    if (!editState) {
      return;
    }

    setFormError(null);
    menuItemImageUpload.clearError();

    try {
      if (editState.mode === "create") {
        const createdItem = await createMenuItem.mutateAsync({
          kitchenId: editState.kitchenId,
          categoryId: payload.categoryId,
          name: payload.name,
          description: payload.description,
          priceMinor: payload.priceMinor,
          foodType: payload.foodType,
          allergens: payload.allergens,
          isActive: payload.isActive,
          isAvailable: payload.isAvailable,
          isPreOrderOnly: payload.isPreOrderOnly,
          preOrderMode: payload.preOrderMode,
          availableFromDate: payload.availableFromDate,
          availableToDate: payload.availableToDate,
        });

        if (payload.imageFile) {
          let uploadedAssetId: string | null = null;

          try {
            const uploadedAsset = await menuItemImageUpload.upload(
              payload.imageFile,
              {
                entityId: createdItem.id,
              },
            );
            uploadedAssetId = uploadedAsset.id;

            await updateMenuItem.mutateAsync({
              id: createdItem.id,
              data: {
                description: undefined,
                imageUrl: uploadedAsset.cdnUrl,
              },
            });
          } catch (error) {
            if (uploadedAssetId) {
              await deleteMediaAssetIfPresent(market, uploadedAssetId);
            }

            setEditState({
              mode: "edit",
              item: createdItem,
              kitchenId: editState.kitchenId,
            });
            setFormError(
              error instanceof Error
                ? `${error.message} The menu item was created. You can retry the image upload from here.`
                : "The menu item was created, but the image upload failed. You can retry it from here.",
            );
            return;
          }
        }
      } else {
        let imageUrl: string | null | undefined;
        let uploadedAssetId: string | null = null;

        try {
          if (payload.imageFile) {
            const uploadedAsset = await menuItemImageUpload.upload(
              payload.imageFile,
              {
                entityId: editState.item.id,
              },
            );
            uploadedAssetId = uploadedAsset.id;
            imageUrl = uploadedAsset.cdnUrl;
          } else if (payload.imageAction === "remove") {
            imageUrl = null;
          }

          await updateMenuItem.mutateAsync({
            id: editState.item.id,
            data: {
              categoryId: payload.categoryId,
              name: payload.name,
              description: payload.description,
              imageUrl,
              priceMinor: payload.priceMinor,
              foodType: payload.foodType,
              allergens: payload.allergens,
              isActive: payload.isActive,
              isAvailable: payload.isAvailable,
              isPreOrderOnly: payload.isPreOrderOnly,
              preOrderMode: payload.preOrderMode,
              availableFromDate: payload.availableFromDate,
              availableToDate: payload.availableToDate,
            },
          });
        } catch (error) {
          if (uploadedAssetId) {
            await deleteMediaAssetIfPresent(market, uploadedAssetId);
          }

          throw error;
        }

        if (imageUrl !== undefined && editState.item.imageUrl) {
          await deleteMediaUrlIfPresent(market, editState.item.imageUrl);
        }
      }

      menuItemImageUpload.reset();
      setFormError(null);
      setEditState(null);
    } catch (error) {
      const message = getErrorMessage(error, "Couldn't save the menu item.");
      setFormError(message);
      toast.error(message);
    }
  }

  function handleToggleStatus(
    item: MenuItemDto,
    data: { isActive: boolean } | { isAvailable: boolean },
  ) {
    updateMenuItemStatus.mutate(
      { id: item.id, data },
      {
        onError: (error) =>
          toast.error(getErrorMessage(error, "Couldn't update the item.")),
      },
    );
  }

  async function handleQuickPrice(newPriceMajor: string) {
    if (!priceEdit) return;
    const cleaned = newPriceMajor.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return;
    try {
      await updateMenuItemPrice.mutateAsync({
        id: priceEdit.id,
        data: { priceMinor: Math.round(Number.parseFloat(cleaned) * 100) },
      });
      setPriceEdit(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't update the price."));
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMenuItem.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't delete the menu item."));
    }
  }

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
          Admin Console
        </p>
        <h1 className="text-2xl font-semibold text-foreground">
          Menu Management
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage categories and menu items per brand kitchen.
        </p>
      </header>

      {kitchensQuery.isPending ? (
        <KitchenTabsShimmer />
      ) : kitchensQuery.isError ? (
        <PageStatusPanel
          title="Couldn't load menu setup"
          description={
            kitchensQuery.error instanceof Error
              ? kitchensQuery.error.message
              : "We couldn't fetch the kitchens for this outlet."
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
      ) : kitchens.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No kitchens are provisioned for this outlet yet.
        </div>
      ) : (
        <>
          <BrandTabs
            kitchens={kitchens}
            activeId={activeKitchenId}
            onSelect={setSelectedKitchenId}
          />

          {activeKitchen && (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="min-w-0 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative w-full sm:max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search menu items…"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <Button
                    className="gap-1"
                    onClick={() => {
                      setFormError(null);
                      menuItemImageUpload.reset();
                      setEditState({
                        mode: "create",
                        kitchenId: activeKitchen.id,
                      });
                    }}
                    disabled={categories.length === 0}
                  >
                    <Plus className="size-4" /> Add Menu Item
                  </Button>
                </div>

                <StatusFilterTabs
                  value={statusFilter}
                  onChange={setStatusFilter}
                />

                <div className="overflow-hidden rounded-md border border-border bg-card">
                  <div className="border-b border-border bg-surface-warm px-4 py-3">
                    <p className="text-sm font-semibold text-foreground">
                      Menu Items — {activeKitchen.name}
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        {menuItems.length} item
                        {menuItems.length === 1 ? "" : "s"}
                      </span>
                    </p>
                  </div>

                  {menuItemsQuery.isPending ? (
                    <MenuItemsTableShimmer />
                  ) : menuItemsQuery.isError ? (
                    <div className="p-6">
                      <PageStatusPanel
                        title="Couldn't load menu items"
                        description={
                          menuItemsQuery.error instanceof Error
                            ? menuItemsQuery.error.message
                            : "We couldn't fetch the latest menu items right now."
                        }
                        actions={
                          <Button
                            variant="outline"
                            onClick={() => void menuItemsQuery.refetch()}
                          >
                            Try again
                          </Button>
                        }
                      />
                    </div>
                  ) : menuItems.length === 0 ? (
                    <div className="p-10 text-center text-sm text-muted-foreground">
                      No items match the current filter. Try clearing search or
                      filters, or add your first item.
                    </div>
                  ) : (
                    <>
                      <div className="hidden overflow-x-auto md:block">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Item</TableHead>
                              <TableHead>Category</TableHead>
                              <TableHead>Price</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead className="hidden lg:table-cell">
                                Allergens
                              </TableHead>
                              <TableHead className="text-right">
                                Actions
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {menuItems.map((item) => (
                              <MenuItemRow
                                key={item.id}
                                item={item}
                                currency={currency}
                                locale={locale}
                                onEdit={() => {
                                  setFormError(null);
                                  menuItemImageUpload.reset();
                                  setEditState({
                                    mode: "edit",
                                    item,
                                    kitchenId: activeKitchen.id,
                                  });
                                }}
                                onPriceEdit={() => setPriceEdit(item)}
                                onDelete={() => setDeleteTarget(item)}
                                onToggleStatus={() =>
                                  handleToggleStatus(item, {
                                    isAvailable: !item.isAvailable,
                                  })
                                }
                                isMutating={
                                  updateMenuItemStatus.isPending &&
                                  updateMenuItemStatus.variables?.id === item.id
                                }
                              />
                            ))}
                          </TableBody>
                        </Table>
                      </div>

                      <ul className="divide-y divide-border md:hidden">
                        {menuItems.map((item) => (
                          <MenuItemCard
                            key={item.id}
                            item={item}
                            currency={currency}
                            locale={locale}
                            onEdit={() => {
                              setFormError(null);
                              menuItemImageUpload.reset();
                              setEditState({
                                mode: "edit",
                                item,
                                kitchenId: activeKitchen.id,
                              });
                            }}
                            onPriceEdit={() => setPriceEdit(item)}
                            onDelete={() => setDeleteTarget(item)}
                            onToggleStatus={() =>
                              handleToggleStatus(item, {
                                isAvailable: !item.isAvailable,
                              })
                            }
                            isMutating={
                              updateMenuItemStatus.isPending &&
                              updateMenuItemStatus.variables?.id === item.id
                            }
                          />
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              </div>

              <aside className="min-w-0 space-y-4">
                <CategoriesManager market={market} kitchen={activeKitchen} />
              </aside>
            </div>
          )}
        </>
      )}

      <Dialog
        open={editState !== null}
        onOpenChange={(next) => {
          if (!next) {
            closeEditDialog();
          }
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] overflow-x-hidden overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editState?.mode === "edit" ? "Edit Menu Item" : "Add Menu Item"}
            </DialogTitle>
            <DialogDescription>{activeKitchen?.name}</DialogDescription>
          </DialogHeader>
          {editState !== null && activeKitchen && (
            <MenuItemForm
              key={editState.mode === "edit" ? editState.item.id : "new"}
              categories={categories}
              initialItem={editState.mode === "edit" ? editState.item : null}
              currencyCode={currency}
              onSubmit={handleSubmitForm}
              onCancel={closeEditDialog}
              isSubmitting={
                createMenuItem.isPending ||
                updateMenuItem.isPending ||
                menuItemImageUpload.isUploading
              }
              submitLabel={
                editState.mode === "edit"
                  ? "Save Changes"
                  : "Save & Publish Item"
              }
              submitError={formError}
              isUploadingImage={menuItemImageUpload.isUploading}
              imageUploadProgress={menuItemImageUpload.progress}
              imageUploadError={menuItemImageUpload.error}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={priceEdit !== null}
        onOpenChange={(next) => {
          if (!next) setPriceEdit(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {priceEdit ? `Update Price — ${priceEdit.name}` : "Update Price"}
            </DialogTitle>
          </DialogHeader>
          {priceEdit && (
            <QuickPriceForm
              key={priceEdit.id}
              currency={currency}
              initialPriceMajor={(priceEdit.priceMinor / 100).toFixed(2)}
              isSubmitting={updateMenuItemPrice.isPending}
              onCancel={() => setPriceEdit(null)}
              onSubmit={handleQuickPrice}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(next) => {
          if (!next) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete menu item</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `Remove "${deleteTarget.name}" from this kitchen? This cannot be undone.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteMenuItem.isPending}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function KitchenTabsShimmer() {
  return (
    <div className="-mx-1 flex flex-wrap gap-2 px-1" aria-hidden>
      {Array.from({ length: 3 }, (_, index) => (
        <Shimmer key={index} className="h-9 w-28 rounded-full" />
      ))}
    </div>
  );
}

function MenuItemsTableShimmer() {
  return (
    <ShimmerTable
      className=""
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="hidden lg:table-cell">Allergens</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
      }
      renderCells={() => (
        <>
          <TableCell>
            <div className="flex items-center gap-3">
              <Shimmer className="size-12 shrink-0 rounded-md" />
              <div className="space-y-1.5">
                <Shimmer className="h-4 w-32" />
                <Shimmer className="h-3 w-24" />
              </div>
            </div>
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-20" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-14" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-5 w-20 rounded-full" />
          </TableCell>
          <TableCell className="hidden lg:table-cell">
            <Shimmer className="h-4 w-28" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-8 w-24 rounded-md" />
          </TableCell>
        </>
      )}
      mobile={
        <ul className="divide-y divide-border md:hidden">
          {Array.from({ length: 3 }, (_, index) => (
            <li key={index} className="space-y-3 px-4 py-4">
              <div className="flex items-start gap-3">
                <Shimmer className="size-14 shrink-0 rounded-md" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Shimmer className="h-4 w-36" />
                  <Shimmer className="h-3 w-24" />
                  <Shimmer className="h-5 w-20 rounded-full" />
                </div>
              </div>
              <div className="flex gap-2">
                <Shimmer className="h-8 flex-1 rounded-md" />
                <Shimmer className="h-8 w-10 rounded-md" />
              </div>
            </li>
          ))}
        </ul>
      }
    />
  );
}

function BrandTabs({
  kitchens,
  activeId,
  onSelect,
}: {
  kitchens: KitchenDto[];
  activeId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="-mx-1 flex flex-wrap gap-2 px-1">
      {kitchens.map((kitchen) => {
        const isActive = kitchen.id === activeId;
        return (
          <button
            key={kitchen.id}
            type="button"
            onClick={() => onSelect(kitchen.id)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              isActive
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-surface-warm",
            )}
          >
            {kitchen.name}
          </button>
        );
      })}
    </div>
  );
}

function StatusFilterTabs({
  value,
  onChange,
}: {
  value: MenuItemStatusFilter;
  onChange: (next: MenuItemStatusFilter) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {STATUS_FILTERS.map((filter) => {
        const isActive = filter.value === value;
        return (
          <button
            key={filter.value}
            type="button"
            onClick={() => onChange(filter.value)}
            className={cn(
              "rounded-md border px-3 py-1 text-xs font-medium transition-colors",
              isActive
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-card text-muted-foreground hover:bg-surface-warm",
            )}
          >
            {filter.label}
          </button>
        );
      })}
    </div>
  );
}

function MenuItemRow({
  item,
  currency,
  locale,
  onEdit,
  onPriceEdit,
  onDelete,
  onToggleStatus,
  isMutating,
}: {
  item: MenuItemDto;
  currency: string;
  locale: string;
  onEdit: () => void;
  onPriceEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
  isMutating: boolean;
}) {
  return (
    <TableRow className={cn(!item.isActive && "bg-muted/60")}>
      <TableCell
        className={cn(
          "font-medium",
          !item.isActive && "text-muted-foreground/70",
        )}
      >
        <div className={cn("space-y-1", !item.isActive && "opacity-70")}>
          <p>{item.name}</p>
          <PreOrderBadges item={item} />
        </div>
      </TableCell>
      <TableCell
        className={cn(
          "text-muted-foreground",
          !item.isActive && "text-muted-foreground/60",
        )}
      >
        {item.categoryName}
      </TableCell>
      <TableCell className={cn(!item.isActive && "text-muted-foreground/70")}>
        {formatMoney(item.priceMinor, currency, locale)}
      </TableCell>
      <TableCell>
        <MenuItemStatusBadges
          item={item}
          onToggleAvailability={onToggleStatus}
          isMutating={isMutating}
        />
      </TableCell>
      <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
        {item.allergens.length > 0 ? item.allergens.join(", ") : "—"}
      </TableCell>
      <TableCell className="text-right">
        <div className="inline-flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={onEdit}
            className="gap-1"
          >
            <Pencil className="size-3.5" /> Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onPriceEdit}
            className="border-amber-400 text-amber-700 hover:bg-amber-50"
          >
            Price
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onDelete}
            className="border-destructive/50 text-destructive hover:bg-destructive/10"
            aria-label={`Delete ${item.name}`}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function MenuItemCard({
  item,
  currency,
  locale,
  onEdit,
  onPriceEdit,
  onDelete,
  onToggleStatus,
  isMutating,
}: {
  item: MenuItemDto;
  currency: string;
  locale: string;
  onEdit: () => void;
  onPriceEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
  isMutating: boolean;
}) {
  return (
    <li className={cn("space-y-3 px-4 py-4", !item.isActive && "bg-muted/30")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              "truncate text-sm font-semibold",
              item.isActive ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {item.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {item.categoryName}
          </p>
        </div>
        <p
          className={cn(
            "shrink-0 text-sm font-semibold",
            item.isActive ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {formatMoney(item.priceMinor, currency, locale)}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <MenuItemStatusBadges
          item={item}
          onToggleAvailability={onToggleStatus}
          isMutating={isMutating}
        />
        <PreOrderBadges item={item} />
        {item.allergens.length > 0 && (
          <p className="min-w-0 truncate text-xs text-muted-foreground">
            {item.allergens.join(", ")}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onEdit}
          className="flex-1 gap-1"
        >
          <Pencil className="size-3.5" /> Edit
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onPriceEdit}
          className="flex-1 border-amber-400 text-amber-700 hover:bg-amber-50"
        >
          Price
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onDelete}
          className="border-destructive/50 text-destructive hover:bg-destructive/10"
          aria-label={`Delete ${item.name}`}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </li>
  );
}

// Quick toggle for the customer-facing availability flag (in stock vs greyed-out
// and non-orderable). The active/inactive flag is managed in the edit form.
function PreOrderBadges({ item }: { item: MenuItemDto }) {
  if (!item.isPreOrderOnly && !item.preOrderMode) return null;

  return (
    <div className="flex flex-wrap gap-1">
      {item.isPreOrderOnly ? (
        <Badge variant="outline" className="border-violet-200 text-violet-700">
          Pre-order only
        </Badge>
      ) : null}
      {item.preOrderMode ? (
        <Badge variant="outline" className="border-primary/30 text-primary">
          {item.preOrderMode === "both"
            ? "Advance + pay later"
            : item.preOrderMode === "advance"
              ? "Advance"
              : "Pay later"}
        </Badge>
      ) : null}
    </div>
  );
}

async function deleteMediaUrlIfPresent(market: Market, cdnUrl: string) {
  try {
    await deleteAdminMediaAssetByUrl({ market, data: { cdnUrl } });
  } catch {
    // Best-effort cleanup. Startup media cleanup handles leftovers.
  }
}

async function deleteMediaAssetIfPresent(market: Market, id: string) {
  try {
    await deleteAdminMediaAsset({ market, id });
  } catch {
    // Best-effort cleanup. Startup media cleanup handles leftovers.
  }
}

function QuickPriceForm({
  currency,
  initialPriceMajor,
  isSubmitting,
  onSubmit,
  onCancel,
}: {
  currency: string;
  initialPriceMajor: string;
  isSubmitting: boolean;
  onSubmit: (value: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initialPriceMajor);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) {
      setError("Enter a valid price (e.g. 14.50).");
      return;
    }
    setError(null);
    await onSubmit(value);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="quick-price">New Price ({currency})</Label>
        <Input
          id="quick-price"
          inputMode="decimal"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          autoFocus
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          Update Price
        </Button>
      </div>
    </form>
  );
}
