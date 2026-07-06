"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import gsap from "gsap";

import {
  FULFILLMENT_MOTION,
  useFulfillmentMotion,
} from "@/components/public/home-fulfillment-motion";
import { prefersReducedMotion } from "@/lib/motion/prefers-reduced-motion";
import { parsePublicQuickMode } from "@/lib/public-quick-mode";

type HomeFulfillmentHeroShellProps = {
  children: ReactNode;
};

/**
 * Persistent blue hero shell for fulfillment tabs. The background never
 * unmounts during mode changes — only inner copy animates.
 */
export function HomeFulfillmentHeroShell({
  children,
}: HomeFulfillmentHeroShellProps) {
  const searchParams = useSearchParams();
  const quickMode = parsePublicQuickMode(
    searchParams.get("mode") ?? searchParams.get("quick"),
  );
  const contentRef = useRef<HTMLDivElement>(null);
  const prevModeRef = useRef(quickMode);
  const isFirstRenderRef = useRef(true);
  const { consumeEnterDirection } = useFulfillmentMotion();

  useLayoutEffect(() => {
    const root = contentRef.current;
    if (!root) return;

    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      prevModeRef.current = quickMode;
      return;
    }

    if (prevModeRef.current === quickMode) return;
    prevModeRef.current = quickMode;

    const dir = consumeEnterDirection() ?? 1;
    const copyNodes = gsap.utils.toArray<HTMLElement>(
      root.querySelectorAll("[data-hero-copy]"),
    );
    if (copyNodes.length === 0 || prefersReducedMotion()) return;

    gsap.fromTo(
      copyNodes,
      { opacity: 0, x: dir * FULFILLMENT_MOTION.copyDrift },
      {
        opacity: 1,
        x: 0,
        duration: FULFILLMENT_MOTION.copyDuration,
        stagger: FULFILLMENT_MOTION.copyStagger,
        ease: FULFILLMENT_MOTION.copyEase,
        overwrite: "auto",
        clearProps: "transform",
      },
    );
  }, [quickMode, consumeEnterDirection]);

  return (
    <section className="relative flex w-full flex-col overflow-hidden rounded-b-2xl bg-primary md:rounded-b-[1.25rem]">
      <div
        ref={contentRef}
        className="flex w-full flex-col px-3 py-7 sm:px-4 sm:py-9 md:py-10"
      >
        {children}
      </div>
    </section>
  );
}
