"use client";

import type { Market } from "@repo/shared";

import { PreOrderManager } from "@/components/admin/pre-order-manager";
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
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
          Admin Console
        </p>
        <h1 className="text-2xl font-semibold text-foreground">
          Pre-Order Configuration
        </h1>
        <p className="text-sm text-muted-foreground">
          Build templates, publish them to one or many dates, and manage the
          published slots — each slot is independent once created.
        </p>
      </header>

      <Tabs defaultValue="templates" className="space-y-6">
        <TabsList>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="slots">Published slots</TabsTrigger>
        </TabsList>
        <TabsContent value="templates">
          <TemplateManager market={market} />
        </TabsContent>
        <TabsContent value="slots">
          <PreOrderManager market={market} />
        </TabsContent>
      </Tabs>
    </section>
  );
}
