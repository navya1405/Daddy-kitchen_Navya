"use client";

import { useState } from "react";
import { AlertCircle, Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";

import type { BrandDto, Market } from "@repo/shared";

import { ImageUpload } from "@/components/admin/image-upload";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { FieldError, fieldErrorInputClass } from "@/components/shared/field-error";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  useAdminBrands,
  useUpdateAdminBrand,
} from "@/hooks/admin/brand/use-brands";
import { useMediaUpload } from "@/hooks/admin/media/use-media-upload";
import { getErrorMessage } from "@/lib/error";
import {
  deleteAdminMediaAsset,
  deleteAdminMediaAssetByUrl,
} from "@/services/admin/media.service";
import {
  clearFieldError,
  FIELD_LIMITS,
  hasFieldErrors,
  validateName,
} from "@/lib/form-validation";

type BrandManagerProps = {
  market: Market;
};

export function BrandManager({ market }: BrandManagerProps) {
  const brandsQuery = useAdminBrands(market);
  const brands = brandsQuery.data ?? [];

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
          Admin Console
        </p>
        <h1 className="text-2xl font-semibold text-foreground">
          Brand Management
        </h1>
        <p className="text-sm text-muted-foreground">
          Update brand details and logos for the kitchens assigned to this
          outlet.
        </p>
      </header>

      {brandsQuery.isPending ? (
        <BrandCardsShimmer />
      ) : brandsQuery.isError ? (
        <PageStatusPanel
          title="Couldn't load brands"
          description={
            brandsQuery.error instanceof Error
              ? brandsQuery.error.message
              : "We couldn't fetch brands for this outlet."
          }
          actions={
            <Button
              variant="outline"
              onClick={() => void brandsQuery.refetch()}
            >
              Try again
            </Button>
          }
        />
      ) : brands.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No brands are attached to this outlet yet.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {brands.map((brand) => (
            <BrandCard key={brand.id} brand={brand} market={market} />
          ))}
        </div>
      )}
    </section>
  );
}

function BrandCardsShimmer() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {Array.from({ length: 4 }, (_, index) => (
        <article
          key={index}
          className="space-y-4 rounded-lg border border-border bg-card p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <Shimmer className="h-6 w-40" />
              <Shimmer className="h-4 w-20" />
            </div>
            <Shimmer className="h-5 w-16 rounded-full" />
          </div>
          <Shimmer className="h-32 w-full rounded-md" />
          <div className="grid gap-3">
            <Shimmer className="h-10 w-full rounded-md" />
            <Shimmer className="h-20 w-full rounded-md" />
          </div>
          <div className="flex justify-end">
            <Shimmer className="h-10 w-28 rounded-md" />
          </div>
        </article>
      ))}
    </div>
  );
}

function BrandCard({ brand, market }: { brand: BrandDto; market: Market }) {
  const [name, setName] = useState(brand.name);
  const [description, setDescription] = useState(brand.description ?? "");
  const [selectedLogoFile, setSelectedLogoFile] = useState<File | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string | undefined>
  >({});

  const logoUpload = useMediaUpload("brand_logo", market);
  const updateBrand = useUpdateAdminBrand(market);
  const currentLogoUrl = removeLogo ? null : brand.logoUrl;

  async function handleSave() {
    const nextErrors: Record<string, string | undefined> = {
      name: validateName(name),
    };
    setFieldErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) return;

    setSubmitError(null);
    logoUpload.clearError();

    let uploadedLogo: Awaited<ReturnType<typeof logoUpload.upload>> | null =
      null;

    try {
      let logoUrl: string | null | undefined;

      if (selectedLogoFile) {
        uploadedLogo = await logoUpload.upload(selectedLogoFile, {
          entityId: brand.id,
        });
        logoUrl = uploadedLogo.cdnUrl;
      } else if (removeLogo) {
        logoUrl = null;
      }

      await updateBrand.mutateAsync({
        id: brand.id,
        data: {
          name: name.trim(),
          description:
            description.trim().length > 0 ? description.trim() : null,
          ...(logoUrl !== undefined ? { logoUrl } : {}),
        },
      });

      if (logoUrl !== undefined && brand.logoUrl) {
        await deleteMediaUrlIfPresent(market, brand.logoUrl);
      }

      setSelectedLogoFile(null);
      setRemoveLogo(false);
      logoUpload.reset();
    } catch (saveError) {
      if (uploadedLogo) {
        await deleteMediaAssetIfPresent(market, uploadedLogo.id);
      }

      const message = getErrorMessage(saveError, "Couldn't save brand.");
      setSubmitError(message);
      toast.error(message);
    }
  }

  const isBusy = updateBrand.isPending || logoUpload.isUploading;

  return (
    <article className="space-y-4 rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="truncate text-lg font-semibold text-foreground">
            {brand.name}
          </h2>
          <p className="text-sm text-muted-foreground">{brand.code}</p>
        </div>
        <Badge variant="outline">
          {brand.isActive ? "Active" : "Inactive"}
        </Badge>
      </div>

      {(submitError || logoUpload.error) && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Couldn&apos;t save brand</AlertTitle>
          <AlertDescription>{submitError ?? logoUpload.error}</AlertDescription>
        </Alert>
      )}

      <ImageUpload
        target="brand_logo"
        label="Brand logo"
        previewAlt={`${brand.name} logo preview`}
        description="Upload a brand logo. JPEG, PNG, WEBP, or SVG only. Up to 2 MB."
        selectedFile={selectedLogoFile}
        initialUrl={currentLogoUrl}
        disabled={isBusy}
        isUploading={logoUpload.isUploading}
        progress={logoUpload.progress}
        uploadError={logoUpload.error}
        onFileChange={(file) => {
          setSelectedLogoFile(file);
          setRemoveLogo(false);
        }}
        onRemoveImage={() => {
          setSelectedLogoFile(null);
          setRemoveLogo(Boolean(brand.logoUrl));
        }}
      />

      <div className="grid gap-3">
        <label className="space-y-1 text-sm font-medium text-foreground">
          <span>Name</span>
          <Input
            value={name}
            disabled={isBusy}
            maxLength={FIELD_LIMITS.brandName}
            onChange={(event) => {
              setName(event.target.value);
              setFieldErrors((prev) => clearFieldError(prev, "name"));
            }}
            aria-invalid={Boolean(fieldErrors.name)}
            className={fieldErrorInputClass(Boolean(fieldErrors.name))}
          />
          <FieldError message={fieldErrors.name} />
        </label>
        <label className="space-y-1 text-sm font-medium text-foreground">
          <span>Description</span>
          <Textarea
            rows={3}
            value={description}
            disabled={isBusy}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isBusy}>
          {isBusy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Save Brand
        </Button>
      </div>
    </article>
  );
}

async function deleteMediaUrlIfPresent(market: Market, cdnUrl: string) {
  try {
    await deleteAdminMediaAssetByUrl({ market, data: { cdnUrl } });
  } catch {
    // Cleanup is best-effort; stale media cleanup handles leftovers.
  }
}

async function deleteMediaAssetIfPresent(market: Market, id: string) {
  try {
    await deleteAdminMediaAsset({ market, id });
  } catch {
    // Cleanup is best-effort; stale media cleanup handles leftovers.
  }
}
