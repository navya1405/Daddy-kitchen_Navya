import Image from "next/image";
import Link from "next/link";
import type { PublicHomeCategoryDto } from "@repo/shared";

type HomeCategoryStripProps = {
  categories: PublicHomeCategoryDto[];
  /** Deep link to the category's section on its kitchen menu page. */
  resolveCategoryHref: (category: PublicHomeCategoryDto) => string;
};

export function HomeCategoryStrip({
  categories,
  resolveCategoryHref,
}: HomeCategoryStripProps) {
  if (categories.length === 0) {
    return null;
  }

  return (
    <section className="mt-7 sm:mt-8" aria-labelledby="home-category-strip-heading">
      <h2
        id="home-category-strip-heading"
        data-home-reveal
        className="mb-4 text-[1.125rem] font-extrabold leading-tight tracking-[-0.03em] text-primary-800 sm:mb-5 sm:text-[1.25rem]"
      >
        What&apos;s on your mind?
      </h2>

      <div
        data-home-stagger
        className="flex gap-4 overflow-x-auto pb-2 sm:gap-5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((category) => (
          <Link
            key={category.id}
            data-home-stagger-item
            href={resolveCategoryHref(category)}
            className="group flex w-[4.5rem] flex-none flex-col items-center gap-2 text-center outline-none sm:w-20"
          >
            <span className="relative grid size-[4.5rem] place-items-center overflow-hidden rounded-full border border-primary-100 bg-surface-warm shadow-sm transition group-hover:border-primary-300 group-focus-visible:ring-2 group-focus-visible:ring-primary/30 sm:size-20">
              {category.imageUrl ? (
                <Image
                  src={category.imageUrl}
                  alt={category.name}
                  fill
                  sizes="5rem"
                  className="object-cover transition-transform duration-300 group-hover:scale-110"
                />
              ) : (
                <span className="text-lg font-extrabold uppercase text-primary">
                  {category.name.charAt(0)}
                </span>
              )}
            </span>
            <span className="line-clamp-2 text-[0.75rem] font-semibold leading-tight tracking-[-0.01em] text-primary-800">
              {category.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
