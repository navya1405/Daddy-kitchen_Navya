"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import type { AdminBannerDto } from "@repo/shared";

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
import { Switch } from "@/components/ui/switch";

const bannerFormSchema = z.object({
  linkUrl: z
    .string()
    .trim()
    .url("Enter a valid URL (e.g. https://…)")
    .or(z.literal(""))
    .optional(),
  displayOrder: z
    .string()
    .trim()
    .regex(/^\d{1,4}$/, "Enter a whole number between 0 and 9999"),
  isActive: z.boolean(),
});

export type BannerFormValues = z.infer<typeof bannerFormSchema>;

export type BannerFormPayload = {
  linkUrl: string | null;
  displayOrder: number;
  isActive: boolean;
  imageAction: "keep" | "remove" | "replace";
  imageFile: File | null;
  mobileImageAction: "keep" | "remove" | "replace";
  mobileImageFile: File | null;
};

type BannerFormProps = {
  initialBanner?: AdminBannerDto | null;
  onSubmit: (payload: BannerFormPayload) => Promise<void> | void;
  onCancel: () => void;
  isSubmitting: boolean;
  submitLabel?: string;
  submitError?: string | null;
  isUploadingImage?: boolean;
  imageUploadProgress?: number;
  imageUploadError?: string | null;
  isUploadingMobileImage?: boolean;
  mobileImageUploadProgress?: number;
  mobileImageUploadError?: string | null;
};

const DRAFT_BANNER_IMAGE_URL = "https://placeholder.invalid/banner-draft";

export function BannerForm({
  initialBanner,
  onSubmit,
  onCancel,
  isSubmitting,
  submitLabel = "Save Banner",
  submitError,
  isUploadingImage = false,
  imageUploadProgress = 0,
  imageUploadError,
  isUploadingMobileImage = false,
  mobileImageUploadProgress = 0,
  mobileImageUploadError,
}: BannerFormProps) {
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [selectedMobileImageFile, setSelectedMobileImageFile] =
    useState<File | null>(null);
  const [removeMobileImage, setRemoveMobileImage] = useState(false);

  const form = useForm<BannerFormValues>({
    resolver: zodResolver(bannerFormSchema),
    defaultValues: {
      linkUrl: initialBanner?.linkUrl ?? "",
      displayOrder: String(initialBanner?.displayOrder ?? 0),
      isActive: initialBanner?.isActive ?? true,
    },
  });

  async function handleSubmit(values: BannerFormValues) {
    const trimmedLink = values.linkUrl?.trim() ?? "";

    await onSubmit({
      linkUrl: trimmedLink.length > 0 ? trimmedLink : null,
      displayOrder: Number.parseInt(values.displayOrder, 10),
      isActive: values.isActive,
      imageAction: selectedImageFile
        ? "replace"
        : removeImage
          ? "remove"
          : "keep",
      imageFile: selectedImageFile,
      mobileImageAction: selectedMobileImageFile
        ? "replace"
        : removeMobileImage
          ? "remove"
          : "keep",
      mobileImageFile: selectedMobileImageFile,
    });
  }

  const currentImageUrl = removeImage
    ? null
    : getUsableBannerImageUrl(initialBanner?.imageUrl);
  const currentMobileImageUrl = removeMobileImage
    ? null
    : (initialBanner?.mobileImageUrl ?? null);

  const requiresDesktopImage = !currentImageUrl && selectedImageFile === null;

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
            <AlertTitle>Couldn&apos;t save banner</AlertTitle>
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        <ImageUpload
          target="banner"
          label="Desktop banner image"
          previewAlt="Desktop banner preview"
          description="Upload the main banner image. JPEG, PNG, or WEBP only. Up to 5 MB."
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
            setRemoveImage(Boolean(initialBanner?.imageUrl));
          }}
        />

        <ImageUpload
          target="banner_mobile"
          label="Mobile banner image"
          previewAlt="Mobile banner preview"
          description="Optional mobile-specific banner image. JPEG, PNG, or WEBP only. Up to 5 MB."
          selectedFile={selectedMobileImageFile}
          initialUrl={currentMobileImageUrl}
          disabled={isSubmitting}
          isUploading={isUploadingMobileImage}
          progress={mobileImageUploadProgress}
          uploadError={mobileImageUploadError}
          onFileChange={(file) => {
            setSelectedMobileImageFile(file);
            setRemoveMobileImage(false);
          }}
          onRemoveImage={() => {
            setSelectedMobileImageFile(null);
            setRemoveMobileImage(Boolean(initialBanner?.mobileImageUrl));
          }}
        />

        <FormField
          control={form.control}
          name="linkUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Link URL</FormLabel>
              <FormControl>
                <Input placeholder="https://example.com/offers" {...field} />
              </FormControl>
              <FormDescription>
                Optional. Leave blank for a non-clickable banner.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <FormField
            control={form.control}
            name="displayOrder"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Display Order</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={9999}
                    {...field}
                  />
                </FormControl>
                <FormDescription>Lower values appear first.</FormDescription>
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

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting || requiresDesktopImage}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Form>
  );
}

function getUsableBannerImageUrl(imageUrl?: string | null) {
  if (!imageUrl || imageUrl === DRAFT_BANNER_IMAGE_URL) {
    return null;
  }

  return imageUrl;
}
