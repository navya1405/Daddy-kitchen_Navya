"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import type { AdminOfferDto } from "@repo/shared";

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

const offerFormSchema = z.object({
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

export type OfferFormValues = z.infer<typeof offerFormSchema>;

export type OfferFormPayload = {
  linkUrl: string | null;
  displayOrder: number;
  isActive: boolean;
  imageFile: File | null;
};

type OfferFormProps = {
  initialOffer?: AdminOfferDto | null;
  onSubmit: (payload: OfferFormPayload) => Promise<void> | void;
  onCancel: () => void;
  isSubmitting: boolean;
  submitLabel?: string;
  submitError?: string | null;
  isUploadingImage?: boolean;
  imageUploadProgress?: number;
  imageUploadError?: string | null;
};

const DRAFT_OFFER_IMAGE_URL = "https://placeholder.invalid/offer-draft";

export function OfferForm({
  initialOffer,
  onSubmit,
  onCancel,
  isSubmitting,
  submitLabel = "Save Offer",
  submitError,
  isUploadingImage = false,
  imageUploadProgress = 0,
  imageUploadError,
}: OfferFormProps) {
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);

  const form = useForm<OfferFormValues>({
    resolver: zodResolver(offerFormSchema),
    defaultValues: {
      linkUrl: initialOffer?.linkUrl ?? "",
      displayOrder: String(initialOffer?.displayOrder ?? 0),
      isActive: initialOffer?.isActive ?? true,
    },
  });

  async function handleSubmit(values: OfferFormValues) {
    const trimmedLink = values.linkUrl?.trim() ?? "";

    await onSubmit({
      linkUrl: trimmedLink.length > 0 ? trimmedLink : null,
      displayOrder: Number.parseInt(values.displayOrder, 10),
      isActive: values.isActive,
      imageFile: selectedImageFile,
    });
  }

  const currentImageUrl = removeImage
    ? null
    : getUsableOfferImageUrl(initialOffer?.imageUrl);
  const requiresImage = !currentImageUrl && selectedImageFile === null;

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
            <AlertTitle>Couldn&apos;t save offer</AlertTitle>
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        <ImageUpload
          target="offer"
          label="Offer image"
          previewAlt="Offer preview"
          description="Upload image-only offer artwork. Use a wide promotional crop such as 16:7. JPEG, PNG, or WEBP only. Up to 2 MB."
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
            setRemoveImage(Boolean(initialOffer?.imageUrl));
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
                Optional. Leave blank for a non-clickable offer.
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
          <Button type="submit" disabled={isSubmitting || requiresImage}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Form>
  );
}

function getUsableOfferImageUrl(imageUrl?: string | null) {
  if (!imageUrl || imageUrl === DRAFT_OFFER_IMAGE_URL) {
    return null;
  }

  return imageUrl;
}
