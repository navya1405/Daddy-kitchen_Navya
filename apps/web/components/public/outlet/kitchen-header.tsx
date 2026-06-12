"use client";

import { Clock3, Heart, MapPin, Star, Store } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { OutletMenu } from "@/lib/public-api";

import type { OutletHeroStats } from "./types";

type KitchenHeaderProps = {
  outlet: OutletMenu["outlet"];
  stats: OutletHeroStats;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onBrowseMenu: () => void;
};

export function KitchenHeader({
  outlet,
  stats,
  isFavorite,
  onToggleFavorite,
  onBrowseMenu,
}: KitchenHeaderProps) {
  return (
    <Card className="overflow-hidden border-border/70 bg-card shadow-lg shadow-black/5">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,theme(colors.primary/.22),transparent_38%),radial-gradient(circle_at_bottom_right,theme(colors.accent/.18),transparent_34%),linear-gradient(135deg,theme(colors.surface-warm),theme(colors.background),theme(colors.surface-cool))]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,theme(colors.border/.2)_1px,transparent_1px),linear-gradient(to_bottom,theme(colors.border/.2)_1px,transparent_1px)] bg-[size:32px_32px] opacity-40" />

        <CardHeader className="relative gap-6 px-5 py-5 sm:px-6 lg:px-8 lg:py-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <Badge variant="secondary" className="mb-3 rounded-full">
                <Store className="mr-1" />
                Outlet menu
              </Badge>
              <CardTitle className="max-w-2xl text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                {outlet.name}
              </CardTitle>
              <CardDescription className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
                Browse all kitchens in one place, filter the menu quickly, and
                pay from your cart when you are ready — no separate checkout
                step.
              </CardDescription>
            </div>

            <Button
              variant={isFavorite ? "default" : "outline"}
              size="sm"
              onClick={onToggleFavorite}
              aria-pressed={isFavorite}
              className="rounded-full"
            >
              <Heart
                data-icon="inline-start"
                className={isFavorite ? "fill-current" : undefined}
              />
              {isFavorite ? "Saved" : "Save"}
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {stats.cuisines.map((cuisine) => (
              <Badge key={cuisine} variant="outline" className="rounded-full">
                {cuisine}
              </Badge>
            ))}
          </div>
        </CardHeader>
      </div>

      <CardContent className="grid gap-4 px-5 pb-5 sm:px-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,1fr)] lg:px-8 lg:pb-7">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-border/70 bg-background/80 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Rating
            </p>
            <p className="mt-2 flex items-center gap-2 text-xl font-semibold">
              <Star className="size-4 fill-primary text-primary" />
              {stats.rating}
            </p>
          </div>

          <div className="rounded-2xl border border-border/70 bg-background/80 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Delivery
            </p>
            <p className="mt-2 flex items-center gap-2 text-xl font-semibold">
              <Clock3 className="size-4 text-primary" />
              {stats.deliveryWindow}
            </p>
          </div>

          <div className="rounded-2xl border border-border/70 bg-background/80 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Kitchens
            </p>
            <p className="mt-2 text-xl font-semibold">{stats.kitchenCount}</p>
          </div>

          <div className="rounded-2xl border border-border/70 bg-background/80 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              From
            </p>
            <p className="mt-2 text-xl font-semibold">
              {stats.priceStartLabel ?? "Menu live"}
            </p>
          </div>
        </div>

        <div className="flex h-full flex-col justify-between rounded-[1.75rem] border border-border/70 bg-secondary/40 p-5">
          <div className="grid gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="size-4 text-primary" />
              {outlet.city}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Featured kitchen
              </p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">
                {stats.featuredKitchen}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {stats.itemCount} dishes live right now across the outlet.
              </p>
            </div>
          </div>

          <Button
            size="lg"
            onClick={onBrowseMenu}
            className="mt-5 rounded-full"
          >
            Browse menu
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
