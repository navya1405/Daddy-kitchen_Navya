import Image from "next/image";
import Link from "next/link";

import { MenuDishCard } from "@/components/public/menu-dish-card";
import type { CartMode } from "@/lib/cart-mode";
import type { Kitchen, MenuCategory } from "@/lib/public-api";

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function getKitchenAnchor(kitchen: Kitchen) {
  return `kitchen-${slugify(kitchen.slug || kitchen.name)}`;
}

export function getCategoryAnchor(kitchen: Kitchen, category: MenuCategory) {
  return `${getKitchenAnchor(kitchen)}-${slugify(category.slug || category.name)}`;
}

type KitchenMenuSectionProps = {
  kitchen: Kitchen;
  locale: string;
  outletCode: string;
  outletName: string;
  cartMode: CartMode;
  /** When true, omit the kitchen heading (useful on single-kitchen pages that already show the name in the hero). */
  hideHeader?: boolean;
};

export function KitchenMenuSection({
  kitchen,
  locale,
  outletCode,
  outletName,
  cartMode,
  hideHeader = false,
}: KitchenMenuSectionProps) {
  return (
    <section id={getKitchenAnchor(kitchen)} className="scroll-mt-20">
      {!hideHeader ? (
        <div className="mb-3 flex gap-3 border-l-4 border-[var(--primary)] pl-3 sm:mb-4">
          {kitchen.brandLogoUrl ? (
            <Image
              src={kitchen.brandLogoUrl}
              alt=""
              width={44}
              height={44}
              className="size-11 shrink-0 rounded-xl border border-neutral-200 bg-white object-contain p-1.5"
              loading="lazy"
            />
          ) : null}
          <div className="min-w-0">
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
        </div>
      ) : null}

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
                  cartMode={cartMode}
                  kitchen={kitchen}
                  category={category}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
