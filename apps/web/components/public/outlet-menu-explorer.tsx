import Link from "next/link";

import { MenuDishCard } from "@/components/public/menu-dish-card";
import type {
  Kitchen,
  MenuCategory,
  OutletMenu,
} from "@/lib/public-api";

type OutletMenuExplorerProps = {
  outletMenu: OutletMenu;
  locale: string;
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

function collectCategories(outletMenu: OutletMenu) {
  return outletMenu.kitchens.flatMap((kitchen) =>
    kitchen.categories.map((category) => ({ kitchen, category })),
  );
}

function PopularPicks({ outletMenu, locale }: OutletMenuExplorerProps) {
  const picks = collectCategories(outletMenu)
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
    <section className="grid gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-neutral-200 pb-2">
        <div className="flex items-end gap-2">
          <h2 className="text-lg font-extrabold tracking-tight text-neutral-900 sm:text-xl">
            Popular picks
          </h2>
          <span className="mb-0.5 text-[0.6rem] font-black uppercase tracking-[0.18em] text-[var(--primary)]">
            For you
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {picks.map(({ kitchen, item }) => (
          <MenuDishCard
            key={item.id}
            item={item}
            locale={locale}
            outletCode={outletMenu.outlet.code}
            outletName={outletMenu.outlet.name}
            kitchen={kitchen}
          />
        ))}
      </div>
    </section>
  );
}

function KitchenMenuSection({
  kitchen,
  locale,
  outletCode,
  outletName,
}: {
  kitchen: Kitchen;
  locale: string;
  outletCode: string;
  outletName: string;
}) {
  return (
    <section id={getKitchenAnchor(kitchen)} className="scroll-mt-20">
      <div className="mb-3 border-l-4 border-[var(--primary)] pl-3 sm:mb-4">
        <h2 className="text-xl font-extrabold tracking-tight text-neutral-900 sm:text-2xl">
          {kitchen.name}
        </h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {kitchen.categories.map((category) => (
            <Link
              key={category.id}
              href={`#${getCategoryAnchor(kitchen, category)}`}
              className="rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[0.65rem] font-semibold text-neutral-800 transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)] sm:text-[0.6875rem]"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-6 sm:gap-7">
        {kitchen.categories.map((category) => (
          <div
            key={category.id}
            id={getCategoryAnchor(kitchen, category)}
            className="scroll-mt-20"
          >
            <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-neutral-200 pb-1.5">
              <h3 className="text-[0.9375rem] font-bold text-neutral-900 sm:text-base">
                {category.name}
              </h3>
              <span className="text-[0.7rem] font-medium tabular-nums text-neutral-500">
                {category.menuItems.length} item
                {category.menuItems.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {category.menuItems.map((item) => (
                <MenuDishCard
                  key={item.id}
                  item={item}
                  locale={locale}
                  outletCode={outletCode}
                  outletName={outletName}
                  kitchen={kitchen}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function OutletMenuExplorer({ outletMenu, locale }: OutletMenuExplorerProps) {
  return (
    <div className="grid gap-7 sm:gap-8">
      <PopularPicks outletMenu={outletMenu} locale={locale} />
      {outletMenu.kitchens.map((kitchen) => (
        <KitchenMenuSection
          key={kitchen.id}
          kitchen={kitchen}
          locale={locale}
          outletCode={outletMenu.outlet.code}
          outletName={outletMenu.outlet.name}
        />
      ))}
    </div>
  );
}

export { OutletMenuExplorer };
