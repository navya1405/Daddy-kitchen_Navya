import Link from "next/link";

import { AddToCartButton } from "@/components/public/add-to-cart-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatMoney } from "@/lib/money";
import type {
  BranchMenu,
  Kitchen,
  MenuCategory,
  MenuItem,
} from "@/lib/public-api";

type BranchMenuExplorerProps = {
  branchMenu: BranchMenu;
  locale: string;
};

type KitchenCategory = {
  kitchen: Kitchen;
  category: MenuCategory;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function getKitchenAnchor(kitchen: Kitchen) {
  return `kitchen-${slugify(kitchen.slug || kitchen.name)}`;
}

function getCategoryAnchor(kitchen: Kitchen, category: MenuCategory) {
  return `${getKitchenAnchor(kitchen)}-${slugify(category.slug || category.name)}`;
}

function collectCategories(branchMenu: BranchMenu): KitchenCategory[] {
  return branchMenu.kitchens.flatMap((kitchen) =>
    kitchen.categories.map((category) => ({ kitchen, category })),
  );
}

function collectMenuItems(branchMenu: BranchMenu) {
  return collectCategories(branchMenu).flatMap(({ kitchen, category }) =>
    category.menuItems.map((item) => ({ kitchen, category, item })),
  );
}

function formatItemPrice(item: MenuItem, locale: string) {
  return formatMoney(item.priceMinor, item.currency, locale);
}

function getFromLabel(branchMenu: BranchMenu, locale: string) {
  const items = collectMenuItems(branchMenu);
  const firstItem = items[0];

  if (!firstItem) {
    return null;
  }

  const lowestPrice = Math.min(...items.map(({ item }) => item.priceMinor));
  return formatMoney(lowestPrice, firstItem.item.currency, locale);
}

function MenuOverview({ branchMenu, locale }: BranchMenuExplorerProps) {
  const allItems = collectMenuItems(branchMenu);
  const fromLabel = getFromLabel(branchMenu, locale);

  return (
    <section className="rounded-2xl border border-border bg-card px-5 py-5 md:px-8 md:py-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <p className="text-sm font-medium text-muted-foreground">
          {branchMenu.kitchens.length} kitchen
          {branchMenu.kitchens.length === 1 ? "" : "s"} • {allItems.length} dish
          {allItems.length === 1 ? "" : "es"}
          {fromLabel ? ` • Menu from ${fromLabel}` : ""}
        </p>

        <div className="flex flex-wrap gap-2">
          {branchMenu.kitchens.map((kitchen) => (
            <Badge
              key={kitchen.id}
              variant="secondary"
              className="rounded-full"
              asChild
            >
              <Link href={`#${getKitchenAnchor(kitchen)}`}>
                {kitchen.name}
              </Link>
            </Badge>
          ))}
        </div>
      </div>
    </section>
  );
}

function PopularPicks({ branchMenu, locale }: BranchMenuExplorerProps) {
  const picks = collectCategories(branchMenu)
    .flatMap(({ kitchen, category }) =>
      category.menuItems
        .slice(0, 1)
        .map((item) => ({ kitchen, category, item })),
    )
    .slice(0, 4);

  if (picks.length === 0) {
    return null;
  }

  return (
    <section className="grid gap-5">
      <h2 className="text-2xl font-semibold tracking-tight">Popular picks</h2>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {picks.map(({ kitchen, item }) => (
          <Card key={item.id} className="rounded-2xl border border-border">
            <CardHeader className="gap-2 px-5 pb-0 pt-5">
              <CardTitle className="text-lg leading-tight">
                {item.name}
              </CardTitle>
              <CardDescription className="line-clamp-2">
                {item.description || "A popular dish from this branch."}
              </CardDescription>
              <p className="text-xs text-muted-foreground">{kitchen.name}</p>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-3 px-5 pb-5 pt-4">
              <p className="text-lg font-semibold">
                {formatItemPrice(item, locale)}
              </p>
              <AddToCartButton
                branchCode={branchMenu.branch.code}
                branchName={branchMenu.branch.name}
                menuItemId={item.id}
                name={item.name}
                priceMinor={item.priceMinor}
                currency={item.currency}
                kitchenId={kitchen.id}
                kitchenName={kitchen.name}
              />
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

function KitchenMenuSection({
  kitchen,
  locale,
  branchCode,
  branchName,
}: {
  kitchen: Kitchen;
  locale: string;
  branchCode: string;
  branchName: string;
}) {
  return (
    <section
      id={getKitchenAnchor(kitchen)}
      className="scroll-mt-6"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-3xl font-semibold tracking-tight">
          {kitchen.name}
        </h2>

        <div className="flex flex-wrap gap-2">
          {kitchen.categories.map((category) => (
            <Badge
              key={category.id}
              variant="outline"
              className="rounded-full"
              asChild
            >
              <Link href={`#${getCategoryAnchor(kitchen, category)}`}>
                {category.name}
              </Link>
            </Badge>
          ))}
        </div>
      </div>

      <div className="grid gap-6">
        {kitchen.categories.map((category) => (
          <div
            key={category.id}
            id={getCategoryAnchor(kitchen, category)}
            className="scroll-mt-6"
          >
            <div className="mb-3 flex items-baseline gap-3">
              <h3 className="text-xl font-medium">{category.name}</h3>
              <span className="text-sm text-muted-foreground">
                {category.menuItems.length} item
                {category.menuItems.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="grid gap-3">
              {category.menuItems.map((item) => (
                <Card
                  key={item.id}
                  className="rounded-2xl border border-border"
                >
                  <div className="flex items-center justify-between gap-4 px-5 py-4">
                    <div className="grid min-w-0 gap-1">
                      <p className="text-base font-semibold leading-tight">
                        {item.name}
                      </p>
                      {item.description ? (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {item.description}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <p className="text-base font-semibold">
                        {formatItemPrice(item, locale)}
                      </p>
                      <AddToCartButton
                        branchCode={branchCode}
                        branchName={branchName}
                        menuItemId={item.id}
                        name={item.name}
                        priceMinor={item.priceMinor}
                        currency={item.currency}
                        kitchenId={kitchen.id}
                        kitchenName={kitchen.name}
                        variant="outline"
                      />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function BranchMenuExplorer({ branchMenu, locale }: BranchMenuExplorerProps) {
  return (
    <div className="grid gap-6">
      <MenuOverview branchMenu={branchMenu} locale={locale} />
      <PopularPicks branchMenu={branchMenu} locale={locale} />
      {branchMenu.kitchens.map((kitchen) => (
        <KitchenMenuSection
          key={kitchen.id}
          kitchen={kitchen}
          locale={locale}
          branchCode={branchMenu.branch.code}
          branchName={branchMenu.branch.name}
        />
      ))}
    </div>
  );
}

export { BranchMenuExplorer };
