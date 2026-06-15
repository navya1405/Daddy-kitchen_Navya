"use client";

import { Loader2, MapPin } from "lucide-react";
import type { PublicOutletMetadataDto } from "@repo/shared";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useOutlets } from "@/hooks/use-outlets";
import { setSelectedOutlet } from "@/lib/storage/selected-outlet";
import { useRuntime } from "@/providers/runtime-provider";

type OutletSelectorDialogProps = {
  open: boolean;
  initialOutlets: PublicOutletMetadataDto[];
  onOpenChange: (open: boolean) => void;
  onSelected: (code: string) => void;
};

export function OutletSelectorDialog({
  open,
  initialOutlets,
  onOpenChange,
  onSelected,
}: OutletSelectorDialogProps) {
  const runtime = useRuntime();
  const outletsQuery = useOutlets({ enabled: open, initialData: initialOutlets });

  function handlePick(code: string) {
    const outlet = outletsQuery.data?.find((entry) => entry.code === code);
    setSelectedOutlet(code, runtime.market, {
      name: outlet?.name ?? null,
      city: outlet?.city ?? null,
    });
    onSelected(code);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="size-4 text-primary" />
            Choose your outlet
          </DialogTitle>
          <DialogDescription>
            Pick an outlet to start browsing the menu.
          </DialogDescription>
        </DialogHeader>

        <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
          {outletsQuery.isLoading ? (
            <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Loading outlets…
            </div>
          ) : outletsQuery.isError ? (
            <div className="space-y-3 py-2">
              <p className="text-sm text-destructive">
                Couldn&apos;t load outlets. Please try again.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => outletsQuery.refetch()}
              >
                Retry
              </Button>
            </div>
          ) : outletsQuery.data && outletsQuery.data.length > 0 ? (
            outletsQuery.data.map((outlet) => (
              <button
                key={outlet.id}
                type="button"
                onClick={() => handlePick(outlet.code)}
                className="flex flex-col items-start rounded-lg border border-border bg-card px-3 py-2.5 text-left transition hover:border-primary hover:bg-muted"
              >
                <span className="text-sm font-semibold text-foreground">
                  {outlet.name}
                </span>
                {outlet.city || outlet.address ? (
                  <span className="text-xs text-muted-foreground">
                    {outlet.city ?? outlet.address}
                  </span>
                ) : null}
              </button>
            ))
          ) : (
            <p className="py-4 text-sm text-muted-foreground">
              No outlets available right now.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
