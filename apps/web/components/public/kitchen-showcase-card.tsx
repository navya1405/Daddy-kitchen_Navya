import Image from "next/image";
import Link from "next/link";

import { ArrowUpRight, Clock3 } from "lucide-react";

type KitchenShowcaseCardProps = {
  kitchen: {
    slug: string;
    name: string;
    tagline: string;
    imageUrl: string;
    rating?: string;
    timeRange?: string;
  };
  href: string;
};

export function KitchenShowcaseCard({
  kitchen,
  href,
}: KitchenShowcaseCardProps) {
  return (
    <article className="h-full">
      <Link
        href={href}
        className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card outline-none transition-colors hover:border-primary-300 focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2"
      >
        <div className="relative aspect-[1.05/1] overflow-hidden bg-muted">
          <Image
            src={kitchen.imageUrl}
            alt={kitchen.name}
            fill
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 240px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {kitchen.rating && kitchen.timeRange ? (
            <div className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3">
              <div
                className="flex items-center gap-1.5 rounded-full border border-border bg-card/90 px-2.5 py-1 text-[0.6875rem] font-semibold text-primary-800 backdrop-blur-sm"
                aria-label={`${kitchen.rating} average rating · ${kitchen.timeRange}`}
              >
                <span className="tabular-nums tracking-tight">
                  {kitchen.rating}
                </span>
                <span className="text-muted-foreground" aria-hidden>
                  |
                </span>
                <span className="flex items-center gap-1 tabular-nums text-primary-700">
                  <Clock3
                    className="size-3 shrink-0 text-primary"
                    strokeWidth={2}
                  />
                  {kitchen.timeRange.replace(" MIN", " min")}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col border-t border-primary-100 bg-card px-4 pb-4 pt-3.5 sm:px-[1.125rem] sm:pb-4 sm:pt-4">
          <div className="h-px w-9 bg-primary" />
          <h3 className="mt-2 text-[0.9375rem] font-semibold leading-snug tracking-[-0.022em] text-primary-800 sm:text-base">
            {kitchen.name}
          </h3>
          {kitchen.tagline ? (
            <p className="mt-1 line-clamp-1 text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-primary">
              {kitchen.tagline}
            </p>
          ) : null}

          <div className="mt-auto flex items-center justify-between border-t border-primary-100 pt-3.5">
            <span className="text-[0.6875rem] font-semibold tracking-wide text-primary group-hover:text-primary-800">
              Open
            </span>
            <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors group-hover:bg-primary-800">
              <ArrowUpRight className="size-[1.05rem]" strokeWidth={2} />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
