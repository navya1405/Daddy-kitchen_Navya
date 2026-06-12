import { KitchenMenuSection } from "@/components/public/kitchen-menu-section";
import { MenuDishCard } from "@/components/public/menu-dish-card";
import { DEFAULT_CART_MODE, type CartMode } from "@/lib/cart-mode";
import type { OutletMenu } from "@/lib/public-api";

type OutletMenuExplorerProps = {
  outletMenu: OutletMenu;
  locale: string;
  cartMode?: CartMode;
};

function PopularPicks({
  outletMenu,
  locale,
  cartMode = DEFAULT_CART_MODE,
}: OutletMenuExplorerProps) {
  const picks = outletMenu.kitchens
    .flatMap((kitchen) =>
      kitchen.categories.flatMap((category) =>
        category.menuItems
          .slice(0, 1)
          .map((item) => ({ kitchen, category, item })),
      ),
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
        {picks.map(({ kitchen, category, item }) => (
          <MenuDishCard
            key={item.id}
            item={item}
            locale={locale}
            outletCode={outletMenu.outlet.code}
            outletName={outletMenu.outlet.name}
            cartMode={cartMode}
            kitchen={kitchen}
            category={category}
          />
        ))}
      </div>
    </section>
  );
}

function OutletMenuExplorer({
  outletMenu,
  locale,
  cartMode = DEFAULT_CART_MODE,
}: OutletMenuExplorerProps) {
  return (
    <div className="grid gap-7 sm:gap-8">
      <PopularPicks
        outletMenu={outletMenu}
        locale={locale}
        cartMode={cartMode}
      />
      {outletMenu.kitchens.map((kitchen) => (
        <KitchenMenuSection
          key={kitchen.id}
          kitchen={kitchen}
          locale={locale}
          outletCode={outletMenu.outlet.code}
          outletName={outletMenu.outlet.name}
          cartMode={cartMode}
        />
      ))}
    </div>
  );
}

export { OutletMenuExplorer };
