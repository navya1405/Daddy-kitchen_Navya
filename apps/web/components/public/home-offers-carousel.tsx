import Image from "next/image";
import Link from "next/link";

export type HomeOfferImage = {
  id: string;
  imageUrl: string;
  linkUrl?: string | null;
  altText?: string | null;
};

export type HomeOffersCarouselProps = {
  offers: HomeOfferImage[];
};

export function HomeOffersCarousel({ offers }: HomeOffersCarouselProps) {
  if (offers.length === 0) {
    return null;
  }

  return (
    <section className="mt-8 sm:mt-9" aria-labelledby="home-offers-heading">
      <div
        data-home-reveal
        className="mb-4 flex flex-col gap-1.5 sm:mb-5"
      >
        <h2
          id="home-offers-heading"
          className="bg-gradient-to-r from-stone-900 via-primary-900 to-stone-700 bg-clip-text text-[1.125rem] font-extrabold leading-tight tracking-[-0.03em] text-transparent sm:text-[1.25rem]"
        >
          Offers for you
        </h2>
        <p className="max-w-xl text-[0.8125rem] leading-relaxed text-muted-foreground sm:text-[0.84375rem]">
          Limited-time promos from partner kitchens - scroll to explore.
        </p>
      </div>

      <div className="relative">
        <div
          data-home-stagger
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto overflow-y-visible pb-10 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {offers.map((offer) => (
            <OfferImageCard key={offer.id} offer={offer} />
          ))}
        </div>
      </div>
    </section>
  );
}

function OfferImageCard({ offer }: { offer: HomeOfferImage }) {
  const card = (
    <div className="relative aspect-[16/7] w-[min(88vw,32rem)] flex-none overflow-hidden rounded-2xl border border-primary-100 bg-muted shadow-sm transition hover:shadow-md sm:aspect-[16/6]">
      <Image
        src={offer.imageUrl}
        alt={offer.altText ?? "Offer"}
        fill
        sizes="(min-width: 640px) 32rem, 88vw"
        className="object-cover"
      />
    </div>
  );

  if (!offer.linkUrl) {
    return (
      <article data-home-stagger-item className="snap-start">
        {card}
      </article>
    );
  }

  return (
    <article data-home-stagger-item className="snap-start">
      <Link href={offer.linkUrl} aria-label={offer.altText ?? "View offer"}>
        {card}
      </Link>
    </article>
  );
}
