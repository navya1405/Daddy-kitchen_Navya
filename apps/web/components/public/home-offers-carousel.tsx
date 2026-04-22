"use client";

import { useCallback, useId, useRef } from "react";

import Link from "next/link";

import { ChevronRight } from "lucide-react";

function LanternIcon({ className }: { className?: string }) {
  const gradId = `lantern-g-${useId().replace(/:/g, "")}`;
  return (
    <svg
      className={className}
      viewBox="0 0 20 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="4" x2="16" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fef08a" />
          <stop offset="0.45" stopColor="#facc15" />
          <stop offset="1" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <path
        d="M10 0v4M6 4h8M7 6h6a2 2 0 012 2v10a4 4 0 01-4 4 4 4 0 01-4-4V8a2 2 0 012-2z"
        stroke={`url(#${gradId})`}
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M8 18h4M9 22h2"
        stroke="#f6e5a8"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}

function RamadanOfferCard() {
  return (
    <article
      data-offer-card
      className="group relative flex-none snap-start snap-always"
      style={{ width: "min(88vw, 28.75rem)" }}
    >
      <div
        className="relative h-[9.25rem] overflow-hidden rounded-2xl shadow-[0_12px_32px_-8px_rgba(217,119,6,0.42),0_0_0_1px_rgba(180,83,9,0.28)_inset] ring-1 ring-amber-400/70 sm:h-[10.25rem] md:h-[11.125rem]"
        style={{
          background:
            "linear-gradient(105deg, #fef9c3 0%, #fde68a 24%, #fcd34d 52%, #fbbf24 78%, #f59e0b 100%)",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.85] mix-blend-multiply"
          style={{
            background:
              "radial-gradient(ellipse 130% 100% at 14% 38%, rgba(254, 243, 199, 0.55) 0%, transparent 52%), radial-gradient(ellipse 95% 85% at 92% 12%, rgba(251, 191, 36, 0.4) 0%, transparent 46%)",
          }}
        />

        <div className="relative grid h-full grid-cols-[minmax(0,44%)_1fr] sm:grid-cols-[minmax(0,42%)_1fr]">
          <div className="flex flex-col justify-center pl-[1.125rem] pr-2 pb-5 pt-4 sm:pl-5 sm:pb-6 sm:pt-5">
            <div className="flex items-center gap-1.5">
              <LanternIcon className="h-[1.125rem] w-[0.7rem] shrink-0 drop-shadow-[0_0_10px_rgba(251,191,36,0.85)]" />
              <p
                className="text-[0.8125rem] font-semibold leading-none tracking-[0.04em] text-[#92400e] drop-shadow-[0_1px_0_rgba(180,83,9,0.28)] sm:text-[0.875rem]"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                Ramadan Specials
              </p>
              <LanternIcon className="h-[1.125rem] w-[0.7rem] shrink-0 scale-x-[-1] drop-shadow-[0_0_10px_rgba(251,191,36,0.85)]" />
            </div>
            <h3 className="mt-2.5 max-w-[11.5rem] text-[0.9375rem] font-extrabold leading-[1.12] tracking-[-0.02em] text-[#78350f] sm:mt-3 sm:max-w-[13rem] sm:text-[1.0625rem] md:text-[1.125rem]">
              Kebabs, Rich Gravies &amp; More.
            </h3>
            <Link
              href="/search"
              className="mt-3 inline-flex h-8 w-fit items-center justify-center rounded-full bg-[#FF7D29] px-4 text-[0.6875rem] font-bold uppercase tracking-[0.06em] text-white shadow-[0_6px_18px_rgba(255,125,41,0.45)] ring-1 ring-amber-950/15 transition hover:brightness-105 sm:mt-3.5 sm:h-9 sm:px-[1.125rem] sm:text-[0.71875rem]"
            >
              Order Now
            </Link>
          </div>
        </div>

        <div
          className="absolute right-[0.875rem] top-[0.875rem] flex size-[3.25rem] flex-col items-center justify-center rounded-full border-[2.5px] border-amber-600/50 bg-[#fde68a] text-center shadow-[0_8px_22px_rgba(217,119,6,0.4)] ring-1 ring-amber-500/40 sm:right-4 sm:top-4 sm:size-[3.5rem]"
          aria-hidden
        >
          <span className="text-[0.3125rem] font-extrabold uppercase leading-[1.05] tracking-[0.14em] text-amber-800 sm:text-[0.34375rem]">
            Makhani
          </span>
          <span className="mt-0.5 text-[0.4375rem] font-black uppercase leading-none tracking-[0.06em] text-[#ea580c] sm:text-[0.46875rem]">
            Darbar
          </span>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent" />
      </div>

      <div className="absolute -bottom-[0.55rem] left-4 z-10 rounded-full bg-gradient-to-r from-amber-700 to-orange-600 px-3.5 py-1 text-[0.625rem] font-semibold tracking-wide text-white shadow-[0_8px_18px_rgba(234,88,12,0.35)] ring-1 ring-white/50 sm:left-5 sm:px-4 sm:text-[0.65625rem]">
        from Makhani Darbar
      </div>
    </article>
  );
}

function BogoOfferCard({
  variant,
  brandFrom,
}: {
  variant: "red" | "purple";
  brandFrom: string;
}) {
  const grad =
    variant === "red"
      ? "linear-gradient(105deg, #ff8a8a 0%, #ff4d6d 35%, #fb2c36 68%, #e11d48 100%)"
      : "linear-gradient(105deg, #ddd6fe 0%, #a78bfa 32%, #8b5cf6 62%, #7c3aed 100%)";

  const badgeBg =
    variant === "red"
      ? "bg-gradient-to-r from-rose-600 to-red-600"
      : "bg-gradient-to-r from-violet-600 to-fuchsia-600";

  return (
    <article
      data-offer-card
      className="group relative flex-none snap-start snap-always"
      style={{ width: "min(88vw, 28.75rem)" }}
    >
      <div
        className={`relative h-[9.25rem] overflow-hidden rounded-2xl ring-1 sm:h-[10.25rem] md:h-[11.125rem] ${
          variant === "red"
            ? "shadow-[0_14px_36px_-10px_rgba(251,44,54,0.55),0_0_0_1px_rgba(254,202,202,0.45)_inset] ring-rose-300/55"
            : "shadow-[0_14px_36px_-10px_rgba(139,92,246,0.5),0_0_0_1px_rgba(221,214,254,0.5)_inset] ring-violet-300/55"
        }`}
        style={{ background: grad }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-90 mix-blend-multiply"
          style={{
            background:
              variant === "red"
                ? "radial-gradient(ellipse 120% 100% at 10% 42%, rgba(254, 205, 211, 0.55) 0%, transparent 50%), radial-gradient(ellipse 95% 75% at 100% 0%, rgba(251, 113, 133, 0.35) 0%, transparent 48%)"
                : "radial-gradient(ellipse 120% 100% at 10% 42%, rgba(221, 214, 254, 0.55) 0%, transparent 50%), radial-gradient(ellipse 95% 75% at 100% 0%, rgba(167, 139, 250, 0.38) 0%, transparent 48%)",
          }}
        />

        <div className="relative grid h-full grid-cols-[minmax(0,46%)_1fr] sm:grid-cols-[minmax(0,44%)_1fr]">
          <div className="flex flex-col items-start justify-center gap-0 pl-[1.125rem] pr-2 pb-6 pt-4 sm:pl-5 sm:pt-5">
            <div className="inline-flex flex-col overflow-hidden rounded-sm shadow-[0_8px_22px_rgba(15,23,42,0.28)] ring-2 ring-sky-300/55">
              <span className="bg-gradient-to-b from-[#3730a3] to-[#312e81] px-2 py-[0.3125rem] text-[0.625rem] font-black uppercase leading-none tracking-[0.02em] text-white sm:px-2.5 sm:py-1 sm:text-[0.6875rem]">
                Buy 1 Get 1
              </span>
              <span className="bg-gradient-to-b from-[#4f46e5] to-[#4338ca] px-2 py-[0.1875rem] text-[1.625rem] font-black uppercase leading-[0.92] tracking-[-0.04em] text-white sm:px-2.5 sm:text-[1.875rem] md:text-[2rem]">
                Free
              </span>
            </div>
            <div className="mt-1.5 shadow-[0_6px_16px_rgba(15,23,42,0.2)]">
              <span className="inline-block bg-[#fff566] px-2 py-[0.3125rem] text-[0.5625rem] font-black uppercase leading-none tracking-[0.08em] text-neutral-900 ring-1 ring-amber-200/80 sm:px-2.5 sm:text-[0.59375rem]">
                All Day, Everyday
              </span>
            </div>
          </div>
        </div>

        {variant === "red" ? (
          <div
            className="absolute right-[0.75rem] top-[0.75rem] flex w-[2.75rem] flex-col items-center justify-center rounded-full bg-rose-100 py-2.5 shadow-[0_10px_26px_rgba(251,44,54,0.35)] ring-2 ring-rose-300/80 sm:right-3.5 sm:top-3.5 sm:w-[3rem] sm:py-3"
            aria-hidden
          >
            <span className="text-[0.5rem] font-black uppercase leading-none text-[#e11d48] sm:text-[0.53125rem]">
              Oven
            </span>
            <span className="mt-0.5 text-[0.5rem] font-black uppercase leading-none text-[#e11d48] sm:text-[0.53125rem]">
              Story
            </span>
          </div>
        ) : (
          <div
            className="absolute right-[0.75rem] top-[0.75rem] flex w-[2.75rem] flex-col items-center justify-center rounded-full bg-[#fde047] py-2.5 shadow-[0_10px_26px_rgba(124,58,237,0.35)] ring-2 ring-violet-400/75 sm:right-3.5 sm:top-3.5 sm:w-[3rem] sm:py-3"
            aria-hidden
          >
            <span className="text-[0.5625rem] font-black uppercase leading-none tracking-[-0.02em] text-violet-950 sm:text-[0.59375rem]">
              Faasos
            </span>
          </div>
        )}

        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent to-transparent ${
            variant === "red" ? "via-rose-200/55" : "via-violet-200/55"
          }`}
        />
      </div>

      <div
        className={`absolute -bottom-[0.55rem] left-4 z-10 rounded-full px-3.5 py-1 text-[0.625rem] font-semibold tracking-wide shadow-[0_8px_20px_rgba(15,23,42,0.2)] ring-2 sm:left-5 sm:px-4 sm:text-[0.65625rem] ${
          variant === "red"
            ? "text-rose-50 ring-rose-200/70"
            : "text-violet-50 ring-violet-200/70"
        } ${badgeBg}`}
      >
        from {brandFrom}
      </div>
    </article>
  );
}

export function HomeOffersCarousel() {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollNext = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-offer-card]");
    const step = card?.offsetWidth
      ? card.offsetWidth + 16
      : Math.min(el.clientWidth * 0.88, 460 + 16);
    el.scrollBy({ left: step, behavior: "smooth" });
  }, []);

  return (
    <section className="mt-8 sm:mt-9" aria-labelledby="home-offers-heading">
      <div className="mb-4 flex flex-col gap-1.5 sm:mb-5">
        <h2
          id="home-offers-heading"
          className="bg-gradient-to-r from-orange-600 via-[#FF7D29] to-amber-500 bg-clip-text text-[1.125rem] font-extrabold leading-tight tracking-[-0.03em] text-transparent sm:text-[1.25rem]"
        >
          Offers for you
        </h2>
        <p className="max-w-xl text-[0.8125rem] leading-relaxed text-neutral-600 sm:text-[0.84375rem]">
          Limited-time promos from partner kitchens — scroll to explore.
        </p>
      </div>

      <div className="relative">
        <div
          ref={scrollerRef}
          className="flex gap-4 overflow-x-auto overflow-y-visible pb-10 [-ms-overflow-style:none] [scrollbar-width:none] scroll-smooth snap-x snap-mandatory [&::-webkit-scrollbar]:hidden"
        >
          <RamadanOfferCard />
          <BogoOfferCard variant="red" brandFrom="Oven Story" />
          <BogoOfferCard variant="purple" brandFrom="Faasos" />
        </div>

        <button
          type="button"
          onClick={scrollNext}
          className="absolute right-0 top-[calc(50%-1.25rem)] z-20 grid size-11 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-blue-600 text-sky-50 shadow-[0_10px_28px_rgba(56,189,248,0.5)] ring-2 ring-sky-200/80 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7D29] focus-visible:ring-offset-2 sm:size-12"
          aria-label="Scroll offers right"
        >
          <ChevronRight className="size-5 sm:size-[1.35rem]" strokeWidth={2.75} aria-hidden />
        </button>
      </div>
    </section>
  );
}
