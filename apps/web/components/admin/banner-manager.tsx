"use client";

import { useState } from "react";
import Image from "next/image";
import { ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";

import type { AdminBannerDto, Market } from "@repo/shared";

import {
  BannerForm,
  type BannerFormPayload,
} from "@/components/admin/banner-form";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAdminBanners,
  useCreateAdminBanner,
  useDeleteAdminBanner,
  useUpdateAdminBanner,
} from "@/hooks/admin/banner/use-banners";
import { useMediaUpload } from "@/hooks/admin/media/use-media-upload";
import { getErrorMessage } from "@/lib/error";
import { cn } from "@/lib/utils";
import {
  deleteAdminMediaAsset,
  deleteAdminMediaAssetByUrl,
} from "@/services/admin/media.service";

type BannerManagerProps = {
  market: Market;
};

type EditState =
  | { mode: "create" }
  | { mode: "edit"; banner: AdminBannerDto }
  | null;

const DRAFT_BANNER_IMAGE_URL = "https://placeholder.invalid/banner-draft";

export function BannerManager({ market }: BannerManagerProps) {
  const [editState, setEditState] = useState<EditState>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminBannerDto | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const bannersQuery = useAdminBanners(market);
  const createBanner = useCreateAdminBanner(market);
  const updateBanner = useUpdateAdminBanner(market);
  const deleteBanner = useDeleteAdminBanner(market);
  const bannerImageUpload = useMediaUpload("banner", market);

  const banners = bannersQuery.data ?? [];

  function closeEditDialog() {
    bannerImageUpload.reset();
    setFormError(null);
    setEditState(null);
  }

  async function handleSubmitForm(payload: BannerFormPayload) {
    if (!editState) return;

    setFormError(null);
    bannerImageUpload.clearError();

    try {
      if (editState.mode === "create") {
        // Step 1: create draft (inactive) banner so we have an id for uploads.
        const draftBanner = await createBanner.mutateAsync({
          title: payload.title,
          linkUrl: payload.linkUrl,
          displayOrder: payload.displayOrder,
          isActive: false,
        });
        const uploadedAssetIds: string[] = [];

        // Step 2: upload desktop image (required for create).
        let imageUrl: string | undefined;
        if (payload.imageFile) {
          try {
            const uploadedAsset = await bannerImageUpload.upload(
              payload.imageFile,
              { entityId: draftBanner.id },
            );
            uploadedAssetIds.push(uploadedAsset.id);
            imageUrl = uploadedAsset.cdnUrl;
          } catch (error) {
            setEditState({ mode: "edit", banner: draftBanner });
            const message =
              error instanceof Error
                ? `${error.message} The banner draft was created. You can retry the image upload from here.`
                : "The banner draft was created, but the image upload failed. You can retry it from here.";
            setFormError(message);
            toast.error(message);
            return;
          }
        }

        // Step 3: patch the banner with final values.
        try {
          await updateBanner.mutateAsync({
            id: draftBanner.id,
            data: {
              ...(imageUrl !== undefined ? { imageUrl } : {}),
              isActive: payload.isActive,
            },
          });
        } catch (error) {
          await Promise.all(
            uploadedAssetIds.map((id) => deleteMediaAssetIfPresent(market, id)),
          );

          throw error;
        }
      } else {
        const banner = editState.banner;
        let imageUrl: string | undefined;
        const uploadedAssetIds: string[] = [];

        try {
          if (payload.imageFile) {
            const uploadedAsset = await bannerImageUpload.upload(
              payload.imageFile,
              { entityId: banner.id },
            );
            uploadedAssetIds.push(uploadedAsset.id);
            imageUrl = uploadedAsset.cdnUrl;
          }

          await updateBanner.mutateAsync({
            id: banner.id,
            data: {
              ...(imageUrl !== undefined ? { imageUrl } : {}),
              title: payload.title,
              linkUrl: payload.linkUrl,
              displayOrder: payload.displayOrder,
              isActive: payload.isActive,
            },
          });
        } catch (error) {
          await Promise.all(
            uploadedAssetIds.map((id) => deleteMediaAssetIfPresent(market, id)),
          );

          throw error;
        }

        if (imageUrl !== undefined) {
          await deleteMediaUrlIfPresent(market, banner.imageUrl);
        }
      }

      bannerImageUpload.reset();
      setFormError(null);
      setEditState(null);
    } catch (error) {
      const message = getErrorMessage(error, "Couldn't save the banner.");
      setFormError(message);
      toast.error(message);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteBanner.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't delete the banner."));
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
            Admin Console
          </p>
          <h1 className="text-2xl font-semibold text-foreground">
            Banner Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage homepage banner artwork and links for this outlet.
          </p>
        </div>
        <Button
          className="gap-1"
          onClick={() => {
            setFormError(null);
            bannerImageUpload.reset();
            setEditState({ mode: "create" });
          }}
        >
          <Plus className="size-4" /> Add Banner
        </Button>
      </header>

      {bannersQuery.isPending ? (
        <BannersTableShimmer />
      ) : bannersQuery.isError ? (
        <PageStatusPanel
          title="Couldn't load banners"
          description={
            bannersQuery.error instanceof Error
              ? bannersQuery.error.message
              : "We couldn't fetch banners for this outlet."
          }
          actions={
            <Button
              variant="outline"
              onClick={() => void bannersQuery.refetch()}
            >
              Try again
            </Button>
          }
        />
      ) : banners.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No banners have been created yet.
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border border-border bg-card">
          <div className="hidden overflow-x-auto md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Preview</TableHead>
                  <TableHead>Link</TableHead>
                  <TableHead>Display Order</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {banners.map((banner) => (
                  <BannerRow
                    key={banner.id}
                    banner={banner}
                    onEdit={() => {
                      setFormError(null);
                      bannerImageUpload.reset();
                      setEditState({ mode: "edit", banner });
                    }}
                    onDelete={() => setDeleteTarget(banner)}
                  />
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="divide-y divide-border md:hidden">
            {banners.map((banner) => (
              <BannerCard
                key={banner.id}
                banner={banner}
                onEdit={() => {
                  setFormError(null);
                  bannerImageUpload.reset();
                  setEditState({ mode: "edit", banner });
                }}
                onDelete={() => setDeleteTarget(banner)}
              />
            ))}
          </ul>
        </div>
      )}

      <Dialog
        open={editState !== null}
        onOpenChange={(next) => {
          if (!next) {
            closeEditDialog();
          }
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editState?.mode === "edit" ? "Edit Banner" : "Add Banner"}
            </DialogTitle>
            <DialogDescription>
              {editState?.mode === "edit"
                ? "Update the artwork, link, ordering, or status for this banner."
                : "Create a new homepage banner. Upload a desktop image to publish."}
            </DialogDescription>
          </DialogHeader>
          {editState !== null && (
            <BannerForm
              key={editState.mode === "edit" ? editState.banner.id : "new"}
              initialBanner={
                editState.mode === "edit" ? editState.banner : null
              }
              onSubmit={handleSubmitForm}
              onCancel={closeEditDialog}
              isSubmitting={
                createBanner.isPending ||
                updateBanner.isPending ||
                bannerImageUpload.isUploading
              }
              submitLabel={
                editState.mode === "edit" ? "Save Changes" : "Save Banner"
              }
              submitError={formError}
              isUploadingImage={bannerImageUpload.isUploading}
              imageUploadProgress={bannerImageUpload.progress}
              imageUploadError={bannerImageUpload.error}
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
            <DialogTitle>Delete banner</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? "Remove this banner? This cannot be undone."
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
              disabled={deleteBanner.isPending}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function BannersTableShimmer() {
  return (
    <ShimmerTable
      className="overflow-hidden rounded-md border border-border bg-card"
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Preview</TableHead>
            <TableHead>Link</TableHead>
            <TableHead>Display Order</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Updated</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
      }
      renderCells={() => (
        <>
          <TableCell>
            <Shimmer className="h-14 w-24 rounded-md" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-40" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-8" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-5 w-16 rounded-full" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-3 w-28" />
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
                <Shimmer className="h-14 w-24 shrink-0 rounded-md" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Shimmer className="h-5 w-16 rounded-full" />
                  <Shimmer className="h-3 w-full" />
                  <Shimmer className="h-3 w-32" />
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

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "border-transparent",
        isActive
          ? "bg-emerald-100 text-emerald-700"
          : "bg-rose-100 text-rose-700",
      )}
    >
      {isActive ? "Active" : "Inactive"}
    </Badge>
  );
}

function BannerPreview({ banner }: { banner: AdminBannerDto }) {
  const hasPreviewImage = !isDraftBannerImageUrl(banner.imageUrl);

  return (
    <div className="relative h-14 w-24 overflow-hidden rounded-md border border-border bg-surface-warm">
      {hasPreviewImage ? (
        <Image
          src={banner.imageUrl}
          alt="Banner preview"
          fill
          sizes="96px"
          className="object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[0.625rem] font-medium text-muted-foreground">
          <ImagePlus className="size-4" />
          Draft
        </div>
      )}
    </div>
  );
}

function isDraftBannerImageUrl(imageUrl: string) {
  return imageUrl === DRAFT_BANNER_IMAGE_URL;
}

function formatUpdated(updatedAt: string) {
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return updatedAt;
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function BannerRow({
  banner,
  onEdit,
  onDelete,
}: {
  banner: AdminBannerDto;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <TableRow>
      <TableCell>
        <BannerPreview banner={banner} />
      </TableCell>
      <TableCell className="text-muted-foreground">
        {banner.linkUrl ? (
          <a
            href={banner.linkUrl}
            target="_blank"
            rel="noreferrer"
            className="text-primary hover:underline"
          >
            {banner.linkUrl}
          </a>
        ) : (
          <span className="text-xs">—</span>
        )}
      </TableCell>
      <TableCell>{banner.displayOrder}</TableCell>
      <TableCell>
        <StatusBadge isActive={banner.isActive} />
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">
        {formatUpdated(banner.updatedAt)}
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
            onClick={onDelete}
            className="border-destructive/50 text-destructive hover:bg-destructive/10"
            aria-label="Delete banner"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function BannerCard({
  banner,
  onEdit,
  onDelete,
}: {
  banner: AdminBannerDto;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="space-y-3 px-4 py-4">
      <div className="flex items-start gap-3">
        <BannerPreview banner={banner} />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <StatusBadge isActive={banner.isActive} />
            <span className="text-xs text-muted-foreground">
              Order {banner.displayOrder}
            </span>
          </div>
          {banner.linkUrl ? (
            <a
              href={banner.linkUrl}
              target="_blank"
              rel="noreferrer"
              className="block truncate text-xs text-primary hover:underline"
            >
              {banner.linkUrl}
            </a>
          ) : (
            <p className="text-xs text-muted-foreground">No link</p>
          )}
          <p className="text-xs text-muted-foreground">
            Updated {formatUpdated(banner.updatedAt)}
          </p>
        </div>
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
          onClick={onDelete}
          className="border-destructive/50 text-destructive hover:bg-destructive/10"
          aria-label="Delete banner"
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </li>
  );
}
