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
} from "@repo/shared";

import { ImageUpload } from "@/components/admin/image-upload";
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
        initialItem?.categoryId ??
        (categories[0]?.id ? categories[0].id : ""),
      priceMajor: initialItem ? centsToMajorString(initialItem.priceMinor) : "",
      foodType: initialItem?.foodType ?? "veg",
      description: initialItem?.description ?? "",
      allergens: initialItem?.allergens.join(", ") ?? "",
      isActive: initialItem?.isActive ?? true,
    },
  });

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

        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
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
                <FormLabel className="mb-1">Active</FormLabel>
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

        <div className="flex items-center justify-end gap-3 pt-2">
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
