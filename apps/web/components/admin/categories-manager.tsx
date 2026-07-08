"use client";

import { useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerStack } from "@/components/shared/skeletons/shimmer-table";

import type { CategoryDto, KitchenDto, Market } from "@repo/shared";

import { Button } from "@/components/ui/button";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { FieldError, fieldErrorInputClass } from "@/components/shared/field-error";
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
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/lib/error";
import {
  useAdminKitchenCategories,
  useCreateAdminKitchenCategory,
  useDeleteAdminKitchenCategory,
  useUpdateAdminKitchenCategory,
} from "@/hooks/admin/catalog/use-categories";
import {
  clearFieldError,
  FIELD_LIMITS,
  hasFieldErrors,
  validateOptionalMax,
  validateTextField,
} from "@/lib/form-validation";

type CategoriesManagerProps = {
  market: Market;
  kitchen: KitchenDto;
};

type EditingState =
  | { mode: "create" }
  | { mode: "edit"; category: CategoryDto }
  | null;

export function CategoriesManager({ market, kitchen }: CategoriesManagerProps) {
  const [editing, setEditing] = useState<EditingState>(null);
  const [confirmDelete, setConfirmDelete] = useState<CategoryDto | null>(null);

  const categoriesQuery = useAdminKitchenCategories(market, kitchen.id);
  const createCategory = useCreateAdminKitchenCategory(market);
  const updateCategory = useUpdateAdminKitchenCategory(market);
  const deleteCategory = useDeleteAdminKitchenCategory(market);

  const categories = categoriesQuery.data ?? [];

  async function handleSubmit(values: {
    name: string;
    description: string;
    sortOrder: number;
  }) {
    const description = values.description.trim()
      ? values.description.trim()
      : null;
    try {
      if (editing?.mode === "create") {
        await createCategory.mutateAsync({
          kitchenId: kitchen.id,
          data: {
            name: values.name,
            description,
            sortOrder: values.sortOrder,
          },
        });
      } else if (editing?.mode === "edit") {
        await updateCategory.mutateAsync({
          kitchenId: kitchen.id,
          categoryId: editing.category.id,
          data: {
            name: values.name,
            description,
            sortOrder: values.sortOrder,
          },
        });
      }
      setEditing(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't save the category."));
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    try {
      await deleteCategory.mutateAsync({
        kitchenId: kitchen.id,
        categoryId: confirmDelete.id,
      });
      setConfirmDelete(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't delete the category."));
    }
  }

  return (
    <>
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-foreground">
              Categories — {kitchen.name}
            </h3>
            <p className="text-xs text-muted-foreground">
              Curate the category list shown on this kitchen's menu.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => setEditing({ mode: "create" })}
            className="shrink-0 gap-1"
          >
            <Plus className="size-4" /> Add category
          </Button>
        </div>

        {categoriesQuery.isPending ? (
          <CategoriesListShimmer />
        ) : categoriesQuery.isError ? (
          <PageStatusPanel
            className="px-4 py-6"
            title="Couldn't load categories"
            description={
              categoriesQuery.error instanceof Error
                ? categoriesQuery.error.message
                : "We couldn't load category data for this kitchen."
            }
            actions={
              <Button
                variant="outline"
                onClick={() => void categoriesQuery.refetch()}
              >
                Try again
              </Button>
            }
          />
        ) : categories.length === 0 ? (
          <div className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
            No categories yet. Add one to start organising this kitchen's menu.
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-md border border-border bg-card">
            {categories.map((category) => (
              <li
                key={category.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {category.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {category.menuItemCount} item
                    {category.menuItemCount === 1 ? "" : "s"}
                    {category.description ? ` · ${category.description}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setEditing({ mode: "edit", category })}
                    aria-label={`Edit ${category.name}`}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setConfirmDelete(category)}
                    aria-label={`Delete ${category.name}`}
                    disabled={category.menuItemCount > 0}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={editing !== null}
        onOpenChange={(next) => {
          if (!next) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing?.mode === "edit" ? "Edit Category" : "Add Category"}
            </DialogTitle>
            <DialogDescription>{kitchen.name}</DialogDescription>
          </DialogHeader>
          {editing !== null && (
            <CategoryForm
              key={editing.mode === "edit" ? editing.category.id : "new"}
              initial={editing.mode === "edit" ? editing.category : null}
              isSubmitting={
                createCategory.isPending || updateCategory.isPending
              }
              onCancel={() => setEditing(null)}
              onSubmit={handleSubmit}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmDelete !== null}
        onOpenChange={(next) => {
          if (!next) setConfirmDelete(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete category</DialogTitle>
            <DialogDescription>
              {confirmDelete
                ? `Remove "${confirmDelete.name}" from ${kitchen.name}? This cannot be undone.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteCategory.isPending}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function CategoriesListShimmer() {
  return (
    <ShimmerStack
      className="divide-y divide-border rounded-md border border-border bg-card"
      rows={5}
      renderRow={() => (
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0 flex-1 space-y-2">
            <Shimmer className="h-4 w-32" />
            <Shimmer className="h-3 w-48" />
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Shimmer className="size-9 rounded-md" />
            <Shimmer className="size-9 rounded-md" />
          </div>
        </div>
      )}
    />
  );
}

function CategoryForm({
  initial,
  isSubmitting,
  onSubmit,
  onCancel,
}: {
  initial: CategoryDto | null;
  isSubmitting: boolean;
  onSubmit: (values: {
    name: string;
    description: string;
    sortOrder: number;
  }) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [sortOrder, setSortOrder] = useState(
    initial?.sortOrder.toString() ?? "0",
  );
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string | undefined>
  >({});

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string | undefined> = {
      name: validateTextField(name, {
        required: "Name is required.",
        min: 2,
        minMessage: "Name must be at least 2 characters.",
        max: FIELD_LIMITS.categoryName,
      }),
      description: validateOptionalMax(
        description,
        FIELD_LIMITS.categoryDescription,
      ),
    };
    setFieldErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) return;

    const trimmed = name.trim();
    const sortValue = Number.parseInt(sortOrder, 10);
    await onSubmit({
      name: trimmed,
      description,
      sortOrder: Number.isFinite(sortValue) ? sortValue : 0,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="category-name">Name</Label>
        <Input
          id="category-name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setFieldErrors((prev) => clearFieldError(prev, "name"));
          }}
          placeholder="Mains, Starters, Desserts…"
          maxLength={FIELD_LIMITS.categoryName}
          aria-invalid={Boolean(fieldErrors.name)}
          className={fieldErrorInputClass(Boolean(fieldErrors.name))}
        />
        <FieldError message={fieldErrors.name} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="category-desc">Description</Label>
        <Textarea
          id="category-desc"
          rows={3}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            setFieldErrors((prev) => clearFieldError(prev, "description"));
          }}
          placeholder="Optional short description"
          maxLength={FIELD_LIMITS.categoryDescription}
          aria-invalid={Boolean(fieldErrors.description)}
          className={fieldErrorInputClass(Boolean(fieldErrors.description))}
        />
        <FieldError message={fieldErrors.description} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="category-sort">Sort order</Label>
        <Input
          id="category-sort"
          type="number"
          min={0}
          value={sortOrder}
          onChange={(event) => setSortOrder(event.target.value)}
        />
      </div>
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
          {initial ? "Save changes" : "Create category"}
        </Button>
      </div>
    </form>
  );
}
