"use client";

import { useState } from "react";
import { CalendarPlus, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import type {
  AdminPreOrderTemplateDto,
  AdminPreOrderTemplateItemDto,
  AdminPublishPreOrderTemplateInput,
  Market,
} from "@repo/shared";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerStack } from "@/components/shared/skeletons/shimmer-table";
import { PublishDialog } from "@/components/admin/preorder/publish-dialog";
import { TemplateForm } from "@/components/admin/preorder/template-form";
import {
  TemplateItemsCard,
  type TemplateItemFormState,
} from "@/components/admin/preorder/template-items";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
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
import { Switch } from "@/components/ui/switch";
import {
  buildDepositPayload,
  buildTemplatePayload,
  emptyDeposit,
  emptyTemplateForm,
  modeLabel,
  templateFormFromDto,
  type TemplateFormState,
} from "@/lib/preorder";
import { useAdminKitchens } from "@/hooks/admin/catalog/use-kitchens";
import { useAdminMenuItems } from "@/hooks/admin/catalog/use-menu-items";
import {
  useAdminPreOrderTemplates,
  useCreateAdminPreOrderTemplate,
  useCreateAdminPreOrderTemplateItem,
  useDeactivateAdminPreOrderTemplate,
  useDeactivateAdminPreOrderTemplateItem,
  usePublishAdminPreOrderTemplate,
  useUpdateAdminPreOrderTemplate,
  useUpdateAdminPreOrderTemplateItem,
} from "@/hooks/admin/preorder/use-preorder-templates";
import { getErrorMessage } from "@/lib/error";
import { cn } from "@/lib/utils";

const emptyItemForm: TemplateItemFormState = {
  menuItemId: "",
  mode: "inherit",
  deposit: emptyDeposit,
  catalogAvailability: "preorder_and_delivery",
  isActive: true,
};

export function TemplateManager({ market }: { market: Market }) {
  const [selectedKitchenId, setSelectedKitchenId] = useState("all");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    null,
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [templateForm, setTemplateForm] =
    useState<TemplateFormState>(emptyTemplateForm);
  const [itemForm, setItemForm] = useState<TemplateItemFormState>(emptyItemForm);
  const [publishOpen, setPublishOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const kitchensQuery = useAdminKitchens(market);
  const kitchens = kitchensQuery.data ?? [];
  const menuItemsQuery = useAdminMenuItems(market, {
    kitchenId: selectedKitchenId === "all" ? undefined : selectedKitchenId,
    status: "active",
  });
  const templatesQuery = useAdminPreOrderTemplates(market, {
    kitchenId: selectedKitchenId === "all" ? undefined : selectedKitchenId,
    includeInactive,
  });
  const templates = templatesQuery.data ?? [];
  const selectedTemplate =
    templates.find((t) => t.id === selectedTemplateId) ?? null;

  const createTemplate = useCreateAdminPreOrderTemplate(market);
  const updateTemplate = useUpdateAdminPreOrderTemplate(market);
  const deactivateTemplate = useDeactivateAdminPreOrderTemplate(market);
  const createItem = useCreateAdminPreOrderTemplateItem(market);
  const updateItem = useUpdateAdminPreOrderTemplateItem(market);
  const deactivateItem = useDeactivateAdminPreOrderTemplateItem(market);
  const publish = usePublishAdminPreOrderTemplate(market);

  // The picker now lists every active item — adding one onboards it to
  // pre-order (and sets its catalog flags), so we no longer pre-filter to
  // items already flagged.
  const menuItems = menuItemsQuery.data ?? [];

  function resetForm() {
    setEditingId(null);
    setTemplateForm(emptyTemplateForm);
  }

  function startEditing(template: AdminPreOrderTemplateDto) {
    setEditingId(template.id);
    setTemplateForm(templateFormFromDto(template));
  }

  async function handleSubmitTemplate(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setError(null);
    const payload = buildTemplatePayload(templateForm);
    try {
      if (editingId) {
        await updateTemplate.mutateAsync({ templateId: editingId, data: payload });
      } else {
        const created = await createTemplate.mutateAsync({
          ...payload,
          kitchenId: selectedKitchenId === "all" ? null : selectedKitchenId,
        });
        setSelectedTemplateId(created.id);
      }
      resetForm();
    } catch (caught) {
      const message = getErrorMessage(caught, "Couldn't save template.");
      setError(message);
      toast.error(message);
    }
  }

  async function handleAddItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTemplate) return;
    setError(null);
    try {
      await createItem.mutateAsync({
        templateId: selectedTemplate.id,
        data: {
          menuItemId: itemForm.menuItemId,
          mode: itemForm.mode === "inherit" ? null : itemForm.mode,
          ...buildDepositPayload(itemForm.deposit),
          catalogAvailability: itemForm.catalogAvailability,
          isActive: itemForm.isActive,
        },
      });
      setItemForm(emptyItemForm);
    } catch (caught) {
      const message = getErrorMessage(caught, "Couldn't add item.");
      setError(message);
      toast.error(message);
    }
  }

  function reportError(fallback: string) {
    return (caught: unknown) => {
      const message = getErrorMessage(caught, fallback);
      setError(message);
      toast.error(message);
    };
  }

  function handlePublish(input: AdminPublishPreOrderTemplateInput) {
    if (!selectedTemplate) return;
    publish.mutate(
      { templateId: selectedTemplate.id, data: input },
      {
        onError: (error) =>
          toast.error(getErrorMessage(error, "Couldn't publish template.")),
      },
    );
  }

  if (kitchensQuery.isPending) {
    return <TemplateKitchensShimmer />;
  }

  if (kitchensQuery.isError) {
    return (
      <PageStatusPanel
        title="Couldn't load kitchens"
        description="Templates need the outlet kitchen list."
        actions={
          <Button variant="outline" onClick={() => void kitchensQuery.refetch()}>
            Try again
          </Button>
        }
      />
    );
  }

  return (
    <section className="flex h-full min-h-0 flex-col gap-4">
      {error ? (
        <div className="shrink-0 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-stretch">
        <div className="space-y-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1 [scrollbar-gutter:stable]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Filters</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-[1fr_auto]">
              <div className="space-y-1.5">
                <Label>Kitchen</Label>
                <Select
                  value={selectedKitchenId}
                  onValueChange={(value) => {
                    setSelectedKitchenId(value);
                    setSelectedTemplateId(null);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All kitchens</SelectItem>
                    {kitchens.map((kitchen) => (
                      <SelectItem key={kitchen.id} value={kitchen.id}>
                        {kitchen.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <Switch
                  checked={includeInactive}
                  onCheckedChange={setIncludeInactive}
                />
                Include inactive
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle className="text-base">Templates</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void templatesQuery.refetch()}
                className="gap-1"
              >
                <RefreshCw className="size-3.5" /> Refresh
              </Button>
            </CardHeader>
            <CardContent>
              {templatesQuery.isPending ? (
                <TemplatesListShimmer />
              ) : templates.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  No templates yet. Create one to get started.
                </div>
              ) : (
                <div className="grid gap-3">
                  {templates.map((template) => (
                    <TemplateCard
                      key={template.id}
                      template={template}
                      selected={selectedTemplate?.id === template.id}
                      isMutating={deactivateTemplate.isPending}
                      onSelect={() => setSelectedTemplateId(template.id)}
                      onEdit={() => startEditing(template)}
                      onPublish={() => {
                        setSelectedTemplateId(template.id);
                        setPublishOpen(true);
                      }}
                      onDeactivate={() =>
                        void deactivateTemplate
                          .mutateAsync(template.id)
                          .catch(reportError("Couldn't deactivate template."))
                      }
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {selectedTemplate ? (
            <TemplateItemsCard
              template={selectedTemplate}
              menuItems={menuItems}
              form={itemForm}
              setForm={setItemForm}
              isMenuLoading={menuItemsQuery.isPending}
              isSubmitting={createItem.isPending}
              isMutating={updateItem.isPending || deactivateItem.isPending}
              onSubmit={handleAddItem}
              onToggleItem={(item: AdminPreOrderTemplateItemDto) =>
                void updateItem
                  .mutateAsync({
                    templateId: selectedTemplate.id,
                    itemId: item.id,
                    data: { isActive: !item.isActive },
                  })
                  .catch(reportError("Couldn't update item."))
              }
              onDeactivateItem={(item: AdminPreOrderTemplateItemDto) =>
                void deactivateItem
                  .mutateAsync({
                    templateId: selectedTemplate.id,
                    itemId: item.id,
                  })
                  .catch(reportError("Couldn't deactivate item."))
              }
            />
          ) : null}
        </div>

        <Card className="lg:flex lg:min-h-0 lg:flex-col lg:overflow-hidden">
          <CardHeader className="flex shrink-0 flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">
              {editingId ? "Edit template" : "Create template"}
            </CardTitle>
            {editingId ? (
              <Button variant="ghost" size="sm" onClick={resetForm}>
                Cancel
              </Button>
            ) : null}
          </CardHeader>
          <CardContent className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1 [scrollbar-gutter:stable]">
            <TemplateForm
              form={templateForm}
              setForm={setTemplateForm}
              isSubmitting={createTemplate.isPending || updateTemplate.isPending}
              isEditing={Boolean(editingId)}
              onSubmit={handleSubmitTemplate}
            />
          </CardContent>
        </Card>
      </div>

      {selectedTemplate ? (
        <PublishDialog
          template={selectedTemplate}
          open={publishOpen}
          onOpenChange={setPublishOpen}
          isPublishing={publish.isPending}
          result={publish.data ?? null}
          onPublish={handlePublish}
          onReset={() => publish.reset()}
        />
      ) : null}
    </section>
  );
}

function TemplateKitchensShimmer() {
  return (
    <section className="flex h-full min-h-0 flex-col gap-4" aria-hidden>
      <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-stretch">
        <div className="space-y-4 lg:min-h-0 lg:overflow-hidden">
          <Shimmer className="h-32 shrink-0 rounded-lg" />
          <TemplatesListShimmer />
        </div>
        <Shimmer className="min-h-[16rem] rounded-lg lg:min-h-0" />
      </div>
    </section>
  );
}

function TemplatesListShimmer() {
  return (
    <ShimmerStack
      className="grid gap-3"
      rows={4}
      renderRow={() => (
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Shimmer className="h-5 w-36" />
                <Shimmer className="h-5 w-16 rounded-full" />
                <Shimmer className="h-5 w-16 rounded-full" />
              </div>
              <Shimmer className="h-3 w-40" />
            </div>
            <div className="flex gap-2">
              <Shimmer className="h-8 w-16 rounded-md" />
              <Shimmer className="h-8 w-20 rounded-md" />
            </div>
          </div>
        </div>
      )}
    />
  );
}

function TemplateCard({
  template,
  selected,
  isMutating,
  onSelect,
  onEdit,
  onPublish,
  onDeactivate,
}: {
  template: AdminPreOrderTemplateDto;
  selected: boolean;
  isMutating: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onPublish: () => void;
  onDeactivate: () => void;
}) {
  const lastPublished = template.lastPublishedAt
    ? new Date(template.lastPublishedAt).toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "Never published";

  return (
    <div
      className={cn(
        "rounded-2xl border bg-card p-4 transition-colors",
        selected ? "border-primary ring-2 ring-primary/15" : "border-border",
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <button type="button" onClick={onSelect} className="text-left">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-foreground">{template.name}</h3>
            <Badge variant="outline">{template.code}</Badge>
            <Badge
              variant="outline"
              className={
                template.isActive ? "text-emerald-700" : "text-rose-700"
              }
            >
              {template.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {modeLabel(template.mode)} · {template.itemCount} item
            {template.itemCount === 1 ? "" : "s"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Last published: {lastPublished}
          </p>
        </button>
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={onPublish}
            disabled={!template.isActive}
            className="gap-1"
          >
            <CalendarPlus className="size-3.5" /> Publish
          </Button>
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil className="size-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onDeactivate}
            disabled={isMutating}
            className="text-destructive"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
