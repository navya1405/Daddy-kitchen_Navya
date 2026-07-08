"use client";

import type { Market } from "@repo/shared";

import { PreOrderManager } from "@/components/admin/pre-order-manager";
import { PreOrderGuideDialog } from "@/components/admin/preorder/pre-order-guide-dialog";
import { TemplateManager } from "@/components/admin/preorder/template-manager";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

/**
 * Admin pre-order surface: define reusable templates, publish them to dates,
 * and manage the resulting independent slots.
 */
export function PreOrderScreen({ market }: { market: Market }) {
  return (
    <section className="flex flex-col gap-6 lg:h-[calc(100dvh-3.5rem)] lg:max-h-[calc(100dvh-3.5rem)] lg:min-h-0">
      <header className="shrink-0 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
            Admin Console
          </p>
          <h1 className="text-2xl font-semibold text-foreground">
            Pre-Order Configuration
          </h1>
          <p className="text-sm text-muted-foreground">
            Build templates, publish them to one or many dates, and manage the
            published slots. Use the info button for the quick operating guide.
          </p>
        </div>
        <PreOrderGuideDialog />
      </header>

      <Tabs
        defaultValue="templates"
        className="flex min-h-0 flex-1 flex-col gap-6"
      >
        <TabsList className="shrink-0">
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="slots">Published slots</TabsTrigger>
        </TabsList>
        <TabsContent
          value="templates"
          className="min-h-0 flex-1 overflow-hidden"
        >
          <TemplateManager market={market} />
        </TabsContent>
        <TabsContent value="slots" className="min-h-0 overflow-y-auto">
          <PreOrderManager market={market} />
        </TabsContent>
      </Tabs>
    </section>
  );
}
