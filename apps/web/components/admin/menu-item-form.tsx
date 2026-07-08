"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import type {
  CategoryDto,
  MenuItemDto,
  MenuItemFoodType,
  PreOrderMode,
} from "@repo/shared";

import { ImageUpload } from "@/components/admin/image-upload";
import {
  MenuItemAvailabilityBadge,
  MenuItemInactiveBadge,
} from "@/components/admin/menu-item-status-badges";
import { InfoTooltip } from "@/components/shared/info-tooltip";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const foodTypes: Array<{ value: MenuItemFoodType; label: string }> = [
  { value: "veg", label: "Vegetarian" },
  { value: "contains_egg", label: "Contains Egg" },
  { value: "non_veg", label: "Non-Vegetarian" },
];

const menuItemFormSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  categoryId: z.string().uuid("Select a category"),
  priceMajor: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Enter a valid price (e.g. 14.50)"),
  foodType: z.enum(["veg", "contains_egg", "non_veg"]),
  description: z.string().trim().max(500).optional(),
  allergens: z.string().trim().max(200).optional(),
  isActive: z.boolean(),
  isAvailable: z.boolean(),
  isPreOrderOnly: z.boolean(),
  preOrderMode: z.enum(["none", "advance", "pay_later", "both"]),
  availableFromDate: z.string().optional(),
  availableToDate: z.string().optional(),
});

export type MenuItemFormValues = z.infer<typeof menuItemFormSchema>;

export type MenuItemFormPayload = {
  name: string;
  categoryId: string;
  priceMinor: number;
  foodType: MenuItemFoodType;
  description: string | null;
  allergens: string[];
  isActive: boolean;
  isAvailable: boolean;
  isPreOrderOnly: boolean;
  preOrderMode: PreOrderMode | null;
  availableFromDate: string | null;
  availableToDate: string | null;
  imageAction: "keep" | "remove" | "replace";
  imageFile: File | null;
};

type MenuItemFormProps = {
  categories: CategoryDto[];
  initialItem?: MenuItemDto | null;
  currencyCode: string;
  onSubmit: (payload: MenuItemFormPayload) => Promise<void> | void;
  onCancel: () => void;
  isSubmitting: boolean;
  submitLabel?: string;
  submitError?: string | null;
  isUploadingImage?: boolean;
  imageUploadProgress?: number;
  imageUploadError?: string | null;
};

function centsToMajorString(priceMinor: number): string {
  return (priceMinor / 100).toFixed(2);
}

function majorStringToMinor(value: string): number {
  return Math.round(Number.parseFloat(value) * 100);
}

export function MenuItemForm({
  categories,
  initialItem,
  currencyCode,
  onSubmit,
  onCancel,
  isSubmitting,
  submitLabel = "Save & Publish Item",
  submitError,
  isUploadingImage = false,
  imageUploadProgress = 0,
  imageUploadError,
}: MenuItemFormProps) {
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);

  const form = useForm<MenuItemFormValues>({
    resolver: zodResolver(menuItemFormSchema),
    defaultValues: {
      name: initialItem?.name ?? "",
      categoryId:
        initialItem?.categoryId ?? (categories[0]?.id ? categories[0].id : ""),
      priceMajor: initialItem ? centsToMajorString(initialItem.priceMinor) : "",
      foodType: initialItem?.foodType ?? "veg",
      description: initialItem?.description ?? "",
      allergens: initialItem?.allergens.join(", ") ?? "",
      isActive: initialItem?.isActive ?? true,
      isAvailable: initialItem?.isAvailable ?? true,
      isPreOrderOnly: initialItem?.isPreOrderOnly ?? false,
      preOrderMode: initialItem?.preOrderMode ?? "none",
      availableFromDate: initialItem?.availableFromDate ?? "",
      availableToDate: initialItem?.availableToDate ?? "",
    },
  });

  const isActive = form.watch("isActive");
  const isAvailable = form.watch("isAvailable");

  async function handleSubmit(values: MenuItemFormValues) {
    const allergens = values.allergens
      ? values.allergens
          .split(",")
          .map((value) => value.trim())
          .filter((value) => value.length > 0)
      : [];

    await onSubmit({
      name: values.name,
      categoryId: values.categoryId,
      priceMinor: majorStringToMinor(values.priceMajor),
      foodType: values.foodType,
      description: values.description?.trim()
        ? values.description.trim()
        : null,
      allergens,
      isActive: values.isActive,
      isAvailable: values.isAvailable,
      isPreOrderOnly: values.isPreOrderOnly,
      preOrderMode: values.preOrderMode === "none" ? null : values.preOrderMode,
      availableFromDate: values.availableFromDate?.trim()
        ? values.availableFromDate.trim()
        : null,
      availableToDate: values.availableToDate?.trim()
        ? values.availableToDate.trim()
        : null,
      imageAction: selectedImageFile
        ? "replace"
        : removeImage
          ? "remove"
          : "keep",
      imageFile: selectedImageFile,
    });
  }

  const noCategories = categories.length === 0;
  const currentImageUrl = removeImage ? null : (initialItem?.imageUrl ?? null);

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="space-y-4"
        noValidate
      >
        {submitError && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Couldn&apos;t save menu item</AlertTitle>
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Item name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Butter Chicken" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="categoryId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={noCategories}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          noCategories
                            ? "Create a category first"
                            : "Select category"
                        }
                      />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto_auto]">
          <FormField
            control={form.control}
            name="priceMajor"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Price ({currencyCode})</FormLabel>
                <FormControl>
                  <Input inputMode="decimal" placeholder="0.00" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="foodType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Food type</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {foodTypes.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex flex-col justify-end">
                <FormLabel className="mb-1 flex items-center gap-1.5">
                  Active
                  <InfoTooltip
                    label="What does Active do?"
                    text="Active controls whether the item appears on the customer menu at all. Turn it off to fully hide the item (e.g. discontinued or not ready). Inactive items are removed from the menu, not greyed out."
                  />
                </FormLabel>
                <FormControl>
                  <div className="flex h-9 items-center">
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </div>
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="isAvailable"
            render={({ field }) => (
              <FormItem className="flex flex-col justify-end">
                <FormLabel className="mb-1 flex items-center gap-1.5">
                  Available
                  <InfoTooltip
                    label="What does Available do?"
                    text="Available controls stock. When off, the item stays visible on the menu but is shown greyed-out and can't be ordered (temporarily out of stock). Only applies while the item is Active."
                  />
                </FormLabel>
                <FormControl>
                  <div className="flex h-9 items-center">
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </div>
                </FormControl>
              </FormItem>
            )}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/30 px-3 py-2.5">
          <span className="text-xs font-medium text-muted-foreground">
            Menu status preview
          </span>
          {!isActive ? (
            <MenuItemInactiveBadge />
          ) : (
            <MenuItemAvailabilityBadge isAvailable={isAvailable} />
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface-warm/50 p-4">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Pre-order availability
              </p>
              <p className="text-xs text-muted-foreground">
                Configure whether this item can be booked through pre-order
                slots.
              </p>
            </div>
            <FormField
              control={form.control}
              name="isPreOrderOnly"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-xs">Pre-order only</FormLabel>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              control={form.control}
              name="preOrderMode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mode availability</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">Not enabled</SelectItem>
                      <SelectItem value="advance">Advance only</SelectItem>
                      <SelectItem value="pay_later">Pay later only</SelectItem>
                      <SelectItem value="both">Both modes</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="availableFromDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Available from</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="availableToDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Available to</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <ImageUpload
          target="menu_item_image"
          label="Menu item image"
          description="Upload a square or landscape image for the customer menu. JPEG, PNG, or WEBP only. Up to 5 MB."
          selectedFile={selectedImageFile}
          initialUrl={currentImageUrl}
          disabled={isSubmitting}
          isUploading={isUploadingImage}
          progress={imageUploadProgress}
          uploadError={imageUploadError}
          onFileChange={(file) => {
            setSelectedImageFile(file);
            setRemoveImage(false);
          }}
          onRemoveImage={() => {
            setSelectedImageFile(null);
            setRemoveImage(Boolean(initialItem?.imageUrl));
          }}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  rows={3}
                  placeholder="Brief description of the dish…"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="allergens"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Allergens</FormLabel>
              <FormControl>
                <Input placeholder="Gluten, Dairy, Nuts" {...field} />
              </FormControl>
              <FormDescription>
                Comma-separated. Leave blank if none.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="sticky bottom-0 -mx-4 -mb-4 flex items-center justify-end gap-3 border-t bg-popover/95 p-4 backdrop-blur supports-backdrop-filter:bg-popover/85">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting || noCategories}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Form>
  );
}
