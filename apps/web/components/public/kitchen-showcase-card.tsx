import Image from "next/image";
import Link from "next/link";

import { ArrowUpRight, Clock3 } from "lucide-react";

import { cn } from "@/lib/utils";

type KitchenShowcaseCardProps = {
  kitchen: {
    slug: string;
    name: string;
    tagline: string;
    logoUrl: string | null;
    rating?: string;
    timeRange?: string;
  };
  href: string;
};

/**
 * Per-kitchen accent so each kitchen (Weekend Kitchen, Treats Kitchen, …) reads
 * as its own identity under the one Daddy's Kitchen brand, rather than every
 * card sharing the same photo.
 */
const ACCENT_GRADIENTS = [
  "from-amber-400 to-orange-500",
  "from-orange-400 to-rose-500",
  "from-rose-400 to-pink-500",
  "from-emerald-400 to-teal-500",
  "from-violet-400 to-indigo-500",
  "from-sky-400 to-blue-500",
] as const;

function accentForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash + name.charCodeAt(i)) % ACCENT_GRADIENTS.length;
  }
  return ACCENT_GRADIENTS[hash] ?? ACCENT_GRADIENTS[0];
}

export function KitchenShowcaseCard({
  kitchen,
  href,
}: KitchenShowcaseCardProps) {
  const accent = accentForName(kitchen.name);
  const initials = kitchen.name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

  return (
    <article className="h-full">
      <Link
        href={href}
        className="group block h-full overflow-hidden rounded-[1.125rem] border border-border bg-primary-950 shadow-sm outline-none transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2"
      >
        <div
          className={cn(
            "relative grid aspect-[0.86/1] place-items-center overflow-hidden bg-gradient-to-br sm:aspect-[0.95/1]",
            accent,
          )}
        >
          {kitchen.logoUrl ? (
            <Image
              src={kitchen.logoUrl}
              alt={kitchen.name}
              fill
              sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 360px"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <span className="grid size-20 place-items-center rounded-full bg-white/90 text-2xl font-extrabold tracking-tight text-primary-800 shadow-xl ring-1 ring-black/5 sm:size-24 sm:text-3xl">
              {initials}
            </span>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-primary-950/85 via-primary-950/16 to-transparent" />

          {kitchen.rating && kitchen.timeRange ? (
            <div className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3">
              <div
                className="flex items-center gap-1.5 rounded-full border border-white/40 bg-white/90 px-2.5 py-1 text-[0.6875rem] font-semibold text-primary-800 backdrop-blur-sm"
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

          <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
            {kitchen.tagline ? (
              <p className="mb-1.5 line-clamp-1 text-[0.625rem] font-bold uppercase tracking-[0.16em] text-primary-100/90">
                {kitchen.tagline}
              </p>
            ) : null}

            <div className="flex items-end justify-between gap-3">
              <h3 className="line-clamp-2 text-[0.95rem] font-extrabold leading-[1.05] tracking-[-0.035em] text-white drop-shadow-sm sm:text-lg">
                {kitchen.name}
              </h3>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-primary-800 shadow-lg transition-transform group-hover:scale-105 sm:size-9">
                <ArrowUpRight className="size-[1.05rem]" strokeWidth={2.25} />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
