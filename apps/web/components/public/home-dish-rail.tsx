import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import type { PublicMenuItemDto } from "@repo/shared";

import { AddToCartButton } from "@/components/public/add-to-cart-button";
import type { CartMode } from "@/lib/cart-mode";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

const FALLBACK_DISH_IMAGE = "/images/signature-bowl.jpg";

type HomeDishRailProps = {
  title: string;
  subtitle: string;
  items: PublicMenuItemDto[];
  /** kitchenId → kitchen name, used to attribute each dish to its kitchen. */
  kitchenNameById: Map<string, string>;
  outletCode: string;
  outletName: string;
  cartMode: CartMode;
  locale: string;
  /** Deep link to the kitchen menu for a given dish. */
  resolveItemHref: (item: PublicMenuItemDto) => string;
  seeAllHref: string;
};

function DietaryBadge({ foodType }: { foodType: PublicMenuItemDto["foodType"] }) {
  const isVeg = foodType === "veg";
  return (
    <svg
      className="size-[15px] shrink-0"
      viewBox="0 0 20 20"
      fill="none"
      role="img"
      aria-label={isVeg ? "Vegetarian" : "Non-vegetarian"}
    >
      <rect
        x="1.25"
        y="1.25"
        width="17.5"
        height="17.5"
        rx="0.75"
        fill="#fff"
        stroke={isVeg ? "#3D9A36" : "#A05A4A"}
        strokeWidth="1.5"
        vectorEffect="nonScalingStroke"
      />
      {isVeg ? (
        <circle cx="10" cy="10" r="4" fill="#3D9A36" />
      ) : (
        <path d="M10 5.35L14.65 13.4H5.35L10 5.35Z" fill="#A05A4A" />
      )}
    </svg>
  );
}

export function HomeDishRail({
  title,
  subtitle,
  items,
  kitchenNameById,
  outletCode,
  outletName,
  cartMode,
  locale,
  resolveItemHref,
  seeAllHref,
}: HomeDishRailProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section className="mt-7 sm:mt-8" aria-labelledby="home-dish-rail-heading">
      <div
        data-home-reveal
        className="mb-4 flex items-end justify-between gap-4 sm:mb-5"
      >
        <div className="min-w-0 space-y-1">
          <h2
            id="home-dish-rail-heading"
            className="text-[1.125rem] font-extrabold leading-tight tracking-[-0.03em] text-primary-800 sm:text-[1.25rem]"
          >
            {title}
          </h2>
          <p className="max-w-xl text-[0.8125rem] leading-relaxed text-muted-foreground sm:text-[0.84375rem]">
            {subtitle}
          </p>
        </div>
        <Link
          href={seeAllHref}
          className="inline-flex shrink-0 items-center gap-1 text-[0.8125rem] font-semibold text-primary transition hover:text-primary-800"
        >
          See all
          <ChevronRight className="size-4" strokeWidth={2.5} />
        </Link>
      </div>

      <div
        data-home-stagger
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-visible pb-2 sm:gap-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => {
          const kitchenName = kitchenNameById.get(item.kitchenId) ?? outletName;
          const itemHref = resolveItemHref(item);
          return (
            <article
              key={item.id}
              data-home-stagger-item
              className="w-[10.5rem] flex-none snap-start overflow-visible rounded-2xl border border-primary-100 bg-card shadow-sm transition hover:shadow-md sm:w-[12rem]"
            >
              <div className="relative">
                <Link
                  href={itemHref}
                  className="group block aspect-[4/3] overflow-hidden rounded-t-2xl bg-muted outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                >
                  <Image
                    src={item.imageUrl ?? FALLBACK_DISH_IMAGE}
                    alt={item.name}
                    fill
                    sizes="(max-width: 640px) 10.5rem, 12rem"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </Link>

                {/* Plain white "+" control straddling the image's bottom-right
                    edge. Expands into a quantity stepper once the item is in the
                    cart. */}
                <div className="absolute -bottom-4 right-3 z-10">
                  <AddToCartButton
                    outletCode={outletCode}
                    outletName={outletName}
                    menuItemId={item.id}
                    name={item.name}
                    priceMinor={item.priceMinor}
                    currency={item.currencyCode}
                    kitchenId={item.kitchenId}
                    kitchenName={kitchenName}
                    cartMode={cartMode}
                    variant="outline"
                    size="sm"
                    showIcon={false}
                    label={
                      <Plus
                        className="size-5 text-emerald-600"
                        strokeWidth={3}
                        aria-hidden
                      />
                    }
                    className={cn(
                      "size-9 rounded-full !bg-white p-0 ring-1 ring-black/10 border-0 shadow-[0_1px_3px_rgba(16,24,40,0.12),0_4px_10px_-4px_rgba(16,24,40,0.18)]",
                      "transition-transform hover:!bg-white",
                    )}
                    stepperClassName={cn(
                      "h-9 w-[7.5rem] rounded-full !bg-white border-0 ring-1 ring-emerald-600/25 shadow-[0_1px_3px_rgba(16,24,40,0.12),0_4px_10px_-4px_rgba(16,24,40,0.18)]",
                      "[&_button]:text-emerald-600 [&_button:first-child]:rounded-l-full [&_button:last-child]:rounded-r-full [&_button:hover]:bg-emerald-50 [&_button:hover]:text-emerald-700 [&_span]:font-extrabold [&_span]:text-emerald-700",
                    )}
                  />
                </div>
              </div>

              <Link
                href={itemHref}
                className="block px-3 pb-3 pt-5 outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              >
                <div className="mb-1 flex items-center gap-1.5">
                  <DietaryBadge foodType={item.foodType} />
                  <span className="truncate text-[0.625rem] font-semibold uppercase tracking-[0.1em] text-primary">
                    {kitchenName}
                  </span>
                </div>
                <h3 className="line-clamp-1 text-[0.875rem] font-bold leading-snug tracking-[-0.02em] text-primary-800 transition-colors hover:text-primary">
                  {item.name}
                </h3>
                <p className="mt-1.5 text-[0.9375rem] font-semibold tabular-nums tracking-tight text-primary-800">
                  {formatMoney(item.priceMinor, item.currencyCode, locale)}
                </p>
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
