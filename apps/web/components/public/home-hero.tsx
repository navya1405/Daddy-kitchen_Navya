import Link from "next/link";

import { Button } from "@/components/ui/button";

type HomeHeroProps = {
  orderHref: string;
};

export function HomeHero({ orderHref }: HomeHeroProps) {
  return (
    <section className="relative flex min-h-[20.25rem] flex-col overflow-hidden rounded-2xl bg-gradient-to-br from-orange-400 via-primary to-orange-700 sm:min-h-[24.3rem] md:min-h-[min(29.7rem,57.6vh)] md:rounded-[1.25rem]">
      <div className="relative z-10 flex flex-1 flex-col gap-0 md:grid md:grid-cols-[1fr_min(38%,min(320px,42vw))] md:items-stretch">
        <div className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-9 md:px-12 md:py-11 lg:py-[3.375rem]">
          <p className="text-[0.625rem] font-bold uppercase tracking-[0.32em] text-primary-foreground/95 sm:text-[0.6875rem]">
            Campaign • Spring &apos;25
          </p>
          <h1 className="mt-2.5 max-w-[16ch] text-[1.575rem] font-extrabold leading-[1.05] tracking-[-0.03em] text-primary-foreground sm:mt-3.5 sm:text-[1.8rem] md:text-[2.1rem] lg:text-[2.25rem]">
            Gonna Be a Good Day!
          </h1>
          <p className="mt-3.5 max-w-xl text-[0.8125rem] font-medium leading-relaxed text-primary-foreground/95 sm:mt-4 sm:text-[0.84375rem] md:text-[0.9375rem]">
            Free delivery, lower fees, and 10% cashback when you choose pickup.
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:mt-7 sm:flex-row sm:items-center sm:gap-3.5">
            <Button
              asChild
              className="h-8 w-fit min-w-[7.75rem] rounded-full border-0 bg-background px-5 text-[0.6875rem] font-bold uppercase tracking-wide text-primary hover:bg-background/95"
            >
              <Link href={orderHref}>ORDER NOW</Link>
            </Button>
            <p className="max-w-xs text-[0.625rem] leading-relaxed text-primary-foreground/90 sm:max-w-md sm:text-[0.8125rem]">
              New users may qualify for extra credits. T&amp;Cs apply.
            </p>
          </div>
        </div>

        <div
          className="relative hidden min-h-[13.5rem] border-l border-primary-foreground/15 bg-primary-foreground/[0.07] md:block md:h-full md:min-h-[14.85rem]"
          aria-hidden
        />
      </div>
    </section>
  );
}
