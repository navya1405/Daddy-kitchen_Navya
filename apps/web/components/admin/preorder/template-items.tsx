"use client";

import { Plus, Trash2 } from "lucide-react";

import type {
  AdminPreOrderTemplateDto,
  AdminPreOrderTemplateItemDto,
  MenuItemDto,
  PreOrderCatalogAvailability,
  PreOrderMode,
} from "@repo/shared";

import {
  CatalogAvailabilityField,
  DepositFields,
  MenuItemSearchSelect,
} from "@/components/admin/preorder/form-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { depositLabel, modeLabel, type DepositFormState } from "@/lib/preorder";

/** "inherit" means fall back to the template's global default at publish time. */
export type TemplateItemFormState = {
  menuItemId: string;
  mode: PreOrderMode | "inherit";
  deposit: DepositFormState;
  catalogAvailability: PreOrderCatalogAvailability;
  isActive: boolean;
};

function itemModeLabel(mode: PreOrderMode | null): string {
  return mode == null ? "Inherit" : modeLabel(mode);
}

function itemDepositLabel(item: AdminPreOrderTemplateItemDto): string {
  // Null deposit type on a template item means inherit the template default.
  return item.depositType == null ? "Inherit" : depositLabel(item);
}

export function TemplateItemsCard({
  template,
  menuItems,
  form,
  setForm,
  isMenuLoading,
  isSubmitting,
  isMutating,
  onSubmit,
  onToggleItem,
  onDeactivateItem,
}: {
  template: AdminPreOrderTemplateDto;
  menuItems: MenuItemDto[];
  form: TemplateItemFormState;
  setForm: (next: TemplateItemFormState) => void;
  isMenuLoading: boolean;
  isSubmitting: boolean;
  isMutating: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onToggleItem: (item: AdminPreOrderTemplateItemDto) => void;
  onDeactivateItem: (item: AdminPreOrderTemplateItemDto) => void;
}) {
  // Exclude items already on the template from the picker.
  const configuredIds = new Set(template.items.map((item) => item.menuItemId));
  const availableItems = menuItems.filter(
    (item) => !configuredIds.has(item.id),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Template items — {template.name}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          onSubmit={onSubmit}
          className="space-y-3 rounded-2xl border border-border bg-surface-warm/50 p-4"
        >
          <div className="space-y-1.5">
            <Label>Menu item</Label>
            <MenuItemSearchSelect
              items={availableItems}
              value={form.menuItemId}
              onChange={(menuItemId) => setForm({ ...form, menuItemId })}
              disabled={isMenuLoading}
              emptyHint={
                isMenuLoading
                  ? "Loading items…"
                  : "No items available to add."
              }
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Mode</Label>
              <Select
                value={form.mode}
                onValueChange={(value) =>
                  setForm({
                    ...form,
                    mode: value as TemplateItemFormState["mode"],
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="inherit">Inherit</SelectItem>
                  <SelectItem value="advance">Advance</SelectItem>
                  <SelectItem value="pay_later">Pay later</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DepositFields
              value={form.deposit}
              onChange={(deposit) => setForm({ ...form, deposit })}
            />
            <CatalogAvailabilityField
              value={form.catalogAvailability}
              onChange={(catalogAvailability) =>
                setForm({ ...form, catalogAvailability })
              }
            />
          </div>
          <Button
            type="submit"
            disabled={isSubmitting || !form.menuItemId}
            className="gap-1"
          >
            <Plus className="size-4" /> Add item
          </Button>
        </form>

        {template.items.length === 0 ? (
          <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No menu items configured for this template yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Deposit</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {template.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.menuItemName}
                    </TableCell>
                    <TableCell>{itemModeLabel(item.mode)}</TableCell>
                    <TableCell>{itemDepositLabel(item)}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          item.isActive ? "text-emerald-700" : "text-rose-700"
                        }
                      >
                        {item.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isMutating}
                          onClick={() => onToggleItem(item)}
                        >
                          {item.isActive ? "Disable" : "Enable"}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isMutating}
                          className="text-destructive"
                          onClick={() => onDeactivateItem(item)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
