"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import type { AdminOrderDetailDto, Market } from "@repo/shared";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  useAdminOrderDeliveryPartners,
  useAssignAdminOrderDelivery,
} from "@/hooks/admin/orders/use-orders";
import { getErrorMessage } from "@/lib/error";

type OrderAssignDeliveryDialogProps = {
  market: Market;
  order: AdminOrderDetailDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAssigned?: () => void;
};

export function OrderAssignDeliveryDialog({
  market,
  order,
  open,
  onOpenChange,
  onAssigned,
}: OrderAssignDeliveryDialogProps) {
  const [partnerUserId, setPartnerUserId] = useState("");
  const [notes, setNotes] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const partnersQuery = useAdminOrderDeliveryPartners(market, open);
  const assignMutation = useAssignAdminOrderDelivery(market);

  useEffect(() => {
    if (open) {
      setPartnerUserId(order?.deliveryAssignment?.partnerUserId ?? "");
      setNotes("");
      setLocalError(null);
    }
  }, [open, order?.deliveryAssignment?.partnerUserId]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocalError(null);

    if (!order) return;
    if (!partnerUserId) {
      setLocalError("Select a delivery partner.");
      return;
    }

    try {
      await assignMutation.mutateAsync({
        id: order.id,
        data: {
          partnerUserId,
          notes: notes.trim() ? notes.trim() : null,
        },
      });
      onOpenChange(false);
      onAssigned?.();
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't assign the delivery partner."));
    }
  }

  const submitError = localError;
  const partners = partnersQuery.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign delivery partner</DialogTitle>
          <DialogDescription>
            Assign a rider to order {order?.displayReference}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {submitError ? (
            <Alert variant="destructive">
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="assign-partner">Delivery partner</Label>
            <Select
              value={partnerUserId}
              onValueChange={setPartnerUserId}
              disabled={partnersQuery.isPending}
            >
              <SelectTrigger id="assign-partner">
                <SelectValue
                  placeholder={
                    partnersQuery.isPending
                      ? "Loading partners…"
                      : "Select a partner"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {partners.map((partner) => (
                  <SelectItem
                    key={partner.id}
                    value={partner.id}
                    disabled={!partner.isActive}
                  >
                    {partner.name} ({partner.staffCode}) ·{" "}
                    {partner.activeAssignmentCount} active
                    {partner.isActive ? "" : " · offline"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!partnersQuery.isPending && partners.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No delivery partners are assigned to this outlet yet.
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="assign-notes">Notes</Label>
            <Textarea
              id="assign-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={2}
              placeholder="Optional handover notes"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={assignMutation.isPending}>
              {assignMutation.isPending ? "Assigning…" : "Assign partner"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
