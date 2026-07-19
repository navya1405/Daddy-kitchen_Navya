import Link from "next/link";
import { ArrowLeft, Clock, Sparkles, UtensilsCrossed } from "lucide-react";
import type { PublicCatalogHomeDto, PublicPreorderHomeDto } from "@repo/shared";
import type { EffectiveOutletAvailabilityDto } from "@repo/shared";
import { OutletClosedNotice } from "@/components/public/outlet-closed-notice";

import { KitchenShowcaseCard } from "@/components/public/kitchen-showcase-card";
import { formatMoney } from "@/lib/money";
import { resolveMenuItemHref } from "@/lib/public-menu-links";

type OutletKitchenListViewProps = {
  home: PublicCatalogHomeDto | PublicPreorderHomeDto;
  locale: string;
  modeQuery: string;
  preorderSummary?: string | null;
  availability: EffectiveOutletAvailabilityDto | null;
};

function kitchenHref(
  outletCode: string,
  kitchenSlug: string,
  modeQuery: string,
) {
  const qs = modeQuery ? `?${modeQuery}` : "";
  return `/outlets/${encodeURIComponent(outletCode)}/kitchens/${encodeURIComponent(kitchenSlug)}${qs}`;
}

export function OutletKitchenListView({
  home,
  locale,
  modeQuery,
  preorderSummary,
  availability,
}: OutletKitchenListViewProps) {
  const featuredItems = "featuredItems" in home ? home.featuredItems : [];
  const kitchenSlugById = new Map(
    home.kitchens.map((kitchen) => [kitchen.id, kitchen.slug]),
  );
  return (
    <div className="min-h-full bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-5 sm:px-6 sm:pb-16 sm:pt-6">
        {availability && !availability.instantOrderingOpen ? (
          <div className="mb-5"><OutletClosedNotice availability={availability} locale={locale} /></div>
        ) : null}
        <section className="overflow-hidden rounded-2xl border-2 border-primary bg-card sm:rounded-3xl">
          <div className="relative bg-primary px-5 pb-12 pt-5 sm:px-8 sm:pb-14 sm:pt-7 md:pb-16">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid size-11 shrink-0 place-items-center rounded-2xl border-2 border-primary-foreground/40 bg-primary-foreground/15 sm:size-12">
                  <UtensilsCrossed
                    className="size-5 text-primary-foreground sm:size-[1.35rem]"
                    strokeWidth={2.25}
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[0.58rem] font-black uppercase leading-none tracking-[0.28em] text-primary-foreground/70 sm:text-[0.6rem]">
                    Outlet
                  </p>
                  <p className="mt-1.5 flex items-center gap-1 text-[0.7rem] font-bold text-primary-foreground/95 sm:text-[0.75rem]">
                    <Sparkles
                      className="size-3.5 shrink-0 text-primary-foreground"
                      strokeWidth={2.5}
                    />
                    Pick a kitchen to load its menu
                  </p>
                </div>
              </div>
              <Link
                href="/"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl border-2 border-card bg-card text-primary transition-colors hover:bg-muted sm:size-12"
                aria-label="Back to home"
              >
                <ArrowLeft className="size-5" strokeWidth={2.25} />
              </Link>
            </div>

            <h1 className="mt-8 max-w-[16ch] text-[2rem] font-black leading-[0.95] tracking-[-0.045em] text-primary-foreground sm:mt-10 sm:max-w-[20ch] sm:text-[2.65rem] md:text-[3.15rem]">
              {home.outlet.name}
            </h1>
            <p className="mt-4 max-w-lg text-[0.875rem] font-semibold leading-relaxed text-primary-foreground/90 sm:text-[0.9375rem]">
              Browse live kitchens first. Full categories and dishes load only
              after you choose one.
            </p>
            {preorderSummary ? (
              <p className="mt-3 flex items-center gap-1.5 text-[0.72rem] font-bold text-primary-foreground/95 sm:text-[0.75rem]">
                <Clock
                  className="size-3.5 shrink-0"
                  strokeWidth={2.25}
                  aria-hidden
                />
                {preorderSummary}
              </p>
            ) : null}
          </div>

          <div className="relative z-[1] -mt-7 px-3 pb-5 sm:-mt-9 sm:px-5 sm:pb-6 md:px-6">
            <div className="grid grid-cols-2 gap-2 rounded-2xl border-2 border-border bg-card px-4 py-4 sm:grid-cols-4 sm:gap-2.5 sm:rounded-[1.35rem] sm:px-5 sm:py-5 md:px-6 md:py-6">
              <StatTile
                label="Area"
                value={home.outlet.city ?? home.outlet.market}
                icon={Clock}
              />
              <StatTile
                label="Kitchens"
                value={String(home.kitchens.length)}
                icon={UtensilsCrossed}
              />
              <StatTile
                label="Featured"
                value={String(featuredItems.length)}
                icon={Sparkles}
              />
              <StatTile
                label="Mode"
                value={preorderSummary ? "Preorder" : "Live"}
                icon={Clock}
              />
            </div>
          </div>
        </section>

        <section className="mt-8 sm:mt-10" aria-labelledby="kitchens-heading">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-primary">
                Kitchens
              </p>
              <h2
                id="kitchens-heading"
                className="mt-1 text-2xl font-extrabold tracking-tight text-foreground"
              >
                Choose one kitchen
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5">
            {home.kitchens.map((kitchen) => (
              <KitchenShowcaseCard
                key={kitchen.id}
                kitchen={{
                  slug: kitchen.slug,
                  name: kitchen.name,
                  tagline: `${kitchen.menuItemCount} dishes`,
                  logoUrl: kitchen.brandLogoUrl,
                }}
                href={kitchenHref(home.outlet.code, kitchen.slug, modeQuery)}
              />
            ))}
          </div>
        </section>

        {featuredItems.length > 0 ? (
          <section className="mt-8 rounded-2xl border border-primary-100 bg-card p-4 sm:mt-10 sm:p-5">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-primary">
              Featured
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {featuredItems.map((item) => {
                const kitchenSlug = kitchenSlugById.get(item.kitchenId);
                const itemHref =
                  kitchenSlug != null
                    ? resolveMenuItemHref(
                        home.outlet.code,
                        kitchenSlug,
                        item.slug,
                        modeQuery,
                      )
                    : null;

                const card = (
                  <>
                    <p className="font-bold leading-snug text-foreground">
                      {item.name}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {item.description ?? item.categoryName}
                    </p>
                    <p className="mt-3 text-sm font-black text-primary">
                      {formatMoney(item.priceMinor, item.currencyCode, locale)}
                    </p>
                  </>
                );

                return itemHref ? (
                  <Link
                    key={item.id}
                    href={itemHref}
                    className="rounded-xl border border-border bg-background p-3 transition-colors hover:border-primary/40 hover:bg-primary/5"
                  >
                    {card}
                  </Link>
                ) : (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border bg-background p-3"
                  >
                    {card}
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Clock;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-border bg-card px-2.5 py-2 sm:rounded-2xl sm:px-3 sm:py-2">
      <span className="text-[0.55rem] font-black uppercase leading-tight tracking-[0.12em] text-muted-foreground sm:text-[0.6rem]">
        {label}
      </span>
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="truncate text-right text-base font-black tabular-nums text-foreground sm:text-lg">
          {value}
        </span>
        <Icon
          className="size-3.5 shrink-0 text-primary sm:size-4"
          strokeWidth={2.25}
          aria-hidden
        />
      </div>
    </div>
  );
}
