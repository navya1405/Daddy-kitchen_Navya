import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";

import type { HomeOfferImage } from "@/components/public/home-offers-carousel";

type HomeFeaturedDealProps = {
  offer: HomeOfferImage;
};

export function HomeFeaturedDeal({ offer }: HomeFeaturedDealProps) {
  const media = (
    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl sm:aspect-[16/6]">
      <Image
        src={offer.imageUrl}
        alt={offer.altText ?? "Featured deal"}
        fill
        sizes="(min-width: 1024px) 64rem, 100vw"
        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
    </div>
  );

  return (
    <section
      data-home-reveal
      className="mt-7 sm:mt-8"
      aria-labelledby="home-featured-deal-heading"
    >
      <div className="mb-4 flex items-center gap-2 sm:mb-5">
        <span className="grid size-7 place-items-center rounded-full bg-primary text-primary-foreground">
          <Sparkles className="size-3.5" strokeWidth={2.5} />
        </span>
        <h2
          id="home-featured-deal-heading"
          className="text-[1.125rem] font-extrabold leading-tight tracking-[-0.03em] text-primary-800 sm:text-[1.25rem]"
        >
          Deal of the day
        </h2>
      </div>

      <div className="group relative overflow-hidden rounded-2xl border border-primary-100 bg-card shadow-sm transition hover:shadow-md">
        {offer.linkUrl ? (
          <Link href={offer.linkUrl} aria-label={offer.altText ?? "View deal"}>
            {media}
            <span className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-full bg-card/90 text-primary-800 shadow-sm backdrop-blur-sm transition group-hover:bg-card">
              <ArrowUpRight className="size-5" strokeWidth={2} />
            </span>
          </Link>
        ) : (
          media
        )}
      </div>
    </section>
  );
}
