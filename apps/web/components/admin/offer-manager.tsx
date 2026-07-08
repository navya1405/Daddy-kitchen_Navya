"use client";

import { useState } from "react";
import Image from "next/image";
import { ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import type { AdminOfferDto, Market } from "@repo/shared";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";
import { OfferForm, type OfferFormPayload } from "@/components/admin/offer-form";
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
  useAdminOffers,
  useCreateAdminOffer,
  useDeleteAdminOffer,
  useUpdateAdminOffer,
} from "@/hooks/admin/offer/use-offers";
import { useMediaUpload } from "@/hooks/admin/media/use-media-upload";
import { getErrorMessage } from "@/lib/error";
import { cn } from "@/lib/utils";
import {
  deleteAdminMediaAsset,
  deleteAdminMediaAssetByUrl,
} from "@/services/admin/media.service";

type OfferManagerProps = {
  market: Market;
};

type EditState =
  | { mode: "create" }
  | { mode: "edit"; offer: AdminOfferDto }
  | null;

const DRAFT_OFFER_IMAGE_URL = "https://placeholder.invalid/offer-draft";

export function OfferManager({ market }: OfferManagerProps) {
  const [editState, setEditState] = useState<EditState>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminOfferDto | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const offersQuery = useAdminOffers(market);
  const createOffer = useCreateAdminOffer(market);
  const updateOffer = useUpdateAdminOffer(market);
  const deleteOffer = useDeleteAdminOffer(market);
  const offerImageUpload = useMediaUpload("offer", market);
  const offers = offersQuery.data ?? [];

  function closeEditDialog() {
    offerImageUpload.reset();
    setFormError(null);
    setEditState(null);
  }

  async function handleSubmitForm(payload: OfferFormPayload) {
    if (!editState) return;

    setFormError(null);
    offerImageUpload.clearError();

    try {
      if (editState.mode === "create") {
        const draftOffer = await createOffer.mutateAsync({
          linkUrl: payload.linkUrl,
          displayOrder: payload.displayOrder,
          isActive: false,
        });
        const uploadedAssetIds: string[] = [];
        let imageUrl: string | undefined;

        if (payload.imageFile) {
          try {
            const uploadedAsset = await offerImageUpload.upload(
              payload.imageFile,
              { entityId: draftOffer.id },
            );
            uploadedAssetIds.push(uploadedAsset.id);
            imageUrl = uploadedAsset.cdnUrl;
          } catch (error) {
            setEditState({ mode: "edit", offer: draftOffer });
            const message =
              error instanceof Error
                ? `${error.message} The offer draft was created. You can retry the image upload from here.`
                : "The offer draft was created, but the image upload failed. You can retry it from here.";
            setFormError(message);
            toast.error(message);
            return;
          }
        }

        try {
          await updateOffer.mutateAsync({
            id: draftOffer.id,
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
        const offer = editState.offer;
        const uploadedAssetIds: string[] = [];
        let imageUrl: string | undefined;

        try {
          if (payload.imageFile) {
            const uploadedAsset = await offerImageUpload.upload(
              payload.imageFile,
              { entityId: offer.id },
            );
            uploadedAssetIds.push(uploadedAsset.id);
            imageUrl = uploadedAsset.cdnUrl;
          }

          await updateOffer.mutateAsync({
            id: offer.id,
            data: {
              ...(imageUrl !== undefined ? { imageUrl } : {}),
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
          await deleteMediaUrlIfPresent(market, offer.imageUrl);
        }
      }

      offerImageUpload.reset();
      setFormError(null);
      setEditState(null);
    } catch (error) {
      const message = getErrorMessage(error, "Couldn't save the offer.");
      setFormError(message);
      toast.error(message);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      const imageUrl = deleteTarget.imageUrl;
      if (!isDraftOfferImageUrl(imageUrl)) {
        await deleteMediaUrlIfPresent(market, imageUrl);
      }
      await deleteOffer.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't delete the offer."));
    }
  }

  return (
    <section className="space-y-6 rounded-xl border border-border bg-card p-5 shadow-sm">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
            Home Offers
          </p>
          <h2 className="text-xl font-semibold text-foreground">
            Image Offers
          </h2>
          <p className="text-sm text-muted-foreground">
            Upload image-only promotional cards for the public homepage.
          </p>
        </div>
        <Button
          className="gap-1"
          onClick={() => {
            setFormError(null);
            offerImageUpload.reset();
            setEditState({ mode: "create" });
          }}
        >
          <Plus className="size-4" /> Add Offer
        </Button>
      </header>

      {offersQuery.isPending ? (
        <OffersTableShimmer />
      ) : offersQuery.isError ? (
        <PageStatusPanel
          title="Couldn't load offers"
          description={
            offersQuery.error instanceof Error
              ? offersQuery.error.message
              : "We couldn't fetch offers for this outlet."
          }
          actions={
            <Button variant="outline" onClick={() => void offersQuery.refetch()}>
              Try again
            </Button>
          }
        />
      ) : offers.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No offers have been created yet.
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
                {offers.map((offer) => (
                  <OfferRow
                    key={offer.id}
                    offer={offer}
                    onEdit={() => {
                      setFormError(null);
                      offerImageUpload.reset();
                      setEditState({ mode: "edit", offer });
                    }}
                    onDelete={() => setDeleteTarget(offer)}
                  />
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="divide-y divide-border md:hidden">
            {offers.map((offer) => (
              <OfferCard
                key={offer.id}
                offer={offer}
                onEdit={() => {
                  setFormError(null);
                  offerImageUpload.reset();
                  setEditState({ mode: "edit", offer });
                }}
                onDelete={() => setDeleteTarget(offer)}
              />
            ))}
          </ul>
        </div>
      )}

      <Dialog
        open={editState !== null}
        onOpenChange={(next) => {
          if (!next) closeEditDialog();
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editState?.mode === "edit" ? "Edit Offer" : "Add Offer"}
            </DialogTitle>
            <DialogDescription>
              {editState?.mode === "edit"
                ? "Update the artwork, link, ordering, or status for this offer."
                : "Create a new homepage offer. Upload artwork to publish."}
            </DialogDescription>
          </DialogHeader>
          {editState !== null && (
            <OfferForm
              key={editState.mode === "edit" ? editState.offer.id : "new"}
              initialOffer={editState.mode === "edit" ? editState.offer : null}
              onSubmit={handleSubmitForm}
              onCancel={closeEditDialog}
              isSubmitting={
                createOffer.isPending ||
                updateOffer.isPending ||
                offerImageUpload.isUploading
              }
              submitLabel={
                editState.mode === "edit" ? "Save Changes" : "Save Offer"
              }
              submitError={formError}
              isUploadingImage={offerImageUpload.isUploading}
              imageUploadProgress={offerImageUpload.progress}
              imageUploadError={offerImageUpload.error}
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
            <DialogTitle>Delete offer</DialogTitle>
            <DialogDescription>
              {deleteTarget ? "Remove this offer? This cannot be undone." : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteOffer.isPending}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function OffersTableShimmer() {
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
            <Shimmer className="h-14 w-28 rounded-md" />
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
                <Shimmer className="h-14 w-28 shrink-0 rounded-md" />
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

function OfferPreview({ offer }: { offer: AdminOfferDto }) {
  const hasPreviewImage = !isDraftOfferImageUrl(offer.imageUrl);

  return (
    <div className="relative h-14 w-28 overflow-hidden rounded-md border border-border bg-surface-warm">
      {hasPreviewImage ? (
        <Image
          src={offer.imageUrl}
          alt="Offer preview"
          fill
          sizes="112px"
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

function isDraftOfferImageUrl(imageUrl: string) {
  return imageUrl === DRAFT_OFFER_IMAGE_URL;
}

function formatUpdated(updatedAt: string) {
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return updatedAt;
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function OfferLink({ linkUrl }: { linkUrl: string | null }) {
  if (!linkUrl) return <span className="text-xs text-muted-foreground">—</span>;

  return (
    <a
      href={linkUrl}
      target="_blank"
      rel="noreferrer"
      className="text-primary hover:underline"
    >
      {linkUrl}
    </a>
  );
}

function OfferRow({
  offer,
  onEdit,
  onDelete,
}: {
  offer: AdminOfferDto;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <TableRow>
      <TableCell>
        <OfferPreview offer={offer} />
      </TableCell>
      <TableCell className="text-muted-foreground">
        <OfferLink linkUrl={offer.linkUrl} />
      </TableCell>
      <TableCell>{offer.displayOrder}</TableCell>
      <TableCell>
        <StatusBadge isActive={offer.isActive} />
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">
        {formatUpdated(offer.updatedAt)}
      </TableCell>
      <TableCell className="text-right">
        <div className="inline-flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={onEdit} className="gap-1">
            <Pencil className="size-3.5" /> Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onDelete}
            className="border-destructive/50 text-destructive hover:bg-destructive/10"
            aria-label="Delete offer"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function OfferCard({
  offer,
  onEdit,
  onDelete,
}: {
  offer: AdminOfferDto;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="space-y-3 px-4 py-4">
      <div className="flex items-start gap-3">
        <OfferPreview offer={offer} />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <StatusBadge isActive={offer.isActive} />
            <span className="text-xs text-muted-foreground">
              Order {offer.displayOrder}
            </span>
          </div>
          {offer.linkUrl ? (
            <a
              href={offer.linkUrl}
              target="_blank"
              rel="noreferrer"
              className="block truncate text-xs text-primary hover:underline"
            >
              {offer.linkUrl}
            </a>
          ) : (
            <p className="text-xs text-muted-foreground">No link</p>
          )}
          <p className="text-xs text-muted-foreground">
            Updated {formatUpdated(offer.updatedAt)}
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
          aria-label="Delete offer"
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </li>
  );
}
