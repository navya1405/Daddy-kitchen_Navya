"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { prefersReducedMotion } from "@/lib/motion/prefers-reduced-motion";
import {
  HOME_CATALOG_READY_EVENT,
  HOME_CATALOG_READY_SELECTOR,
} from "@/components/public/home-catalog-motion-ready";

gsap.registerPlugin(ScrollTrigger);

const REVEAL_EASE = "power3.out";
const REVEAL_DURATION = 0.95;
const REVEAL_Y = 22;
const STAGGER = 0.085;

type HomePageMotionProps = {
  children: ReactNode;
};

export function HomePageMotion({ children }: HomePageMotionProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    if (prefersReducedMotion()) {
      root.dataset.motion = "ready";
      return;
    }

    let ctx: gsap.Context | undefined;
    let raf1 = 0;
    let raf2 = 0;
    let didStart = false;

    // Reveal targets live inside streamed <Suspense> boundaries that React
    // hydrates selectively — often after this parent effect fires, and React
    // hydrates concurrently so it can yield mid-pass. Writing GSAP's inline
    // styles onto a node before React hydrates it makes the server HTML (no
    // style) mismatch the mutated DOM.
    //
    // `immediateRender: false` is what guarantees safety: GSAP writes no inline
    // styles at tween-creation time, only when each ScrollTrigger fires — which
    // is always after hydration. CSS ([data-motion="pending"]) owns the hidden
    // state until then, so there's no flash. We deliberately keep the root in
    // "pending": flipping to "ready" would drop the CSS hide from targets whose
    // trigger hasn't fired yet, revealing them un-animated. GSAP's inline
    // opacity (written on trigger) overrides the CSS rule as each reveals.
    const start = () => {
      if (didStart) return;
      didStart = true;

      ctx = gsap.context(() => {
        root.querySelectorAll("[data-home-reveal]").forEach((section) => {
          gsap.fromTo(
            section,
            { opacity: 0, y: REVEAL_Y },
            {
              opacity: 1,
              y: 0,
              duration: REVEAL_DURATION,
              ease: REVEAL_EASE,
              immediateRender: false,
              scrollTrigger: {
                trigger: section,
                start: "top 89%",
                once: true,
              },
            },
          );
        });

        root.querySelectorAll("[data-home-stagger]").forEach((container) => {
          const items = gsap.utils.toArray<HTMLElement>(
            container.querySelectorAll("[data-home-stagger-item]"),
          );
          if (items.length === 0) return;

          gsap.fromTo(
            items,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.88,
              stagger: STAGGER,
              ease: REVEAL_EASE,
              immediateRender: false,
              scrollTrigger: {
                trigger: container,
                start: "top 87%",
                once: true,
              },
            },
          );
        });
      }, root);

      ScrollTrigger.refresh();
    };

    const scheduleStart = () => {
      if (!root.querySelector(HOME_CATALOG_READY_SELECTOR)) {
        return;
      }

      window.removeEventListener(HOME_CATALOG_READY_EVENT, scheduleStart);
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(start);
      });
    };

    window.addEventListener(HOME_CATALOG_READY_EVENT, scheduleStart);
    scheduleStart();

    return () => {
      window.removeEventListener(HOME_CATALOG_READY_EVENT, scheduleStart);
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      ctx?.revert();
    };
  }, []);

  return (
    <div ref={rootRef} className="home-motion-root" data-motion="pending">
      {children}
    </div>
  );
}
