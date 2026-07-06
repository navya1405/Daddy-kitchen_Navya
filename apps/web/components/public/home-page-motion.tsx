"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { prefersReducedMotion } from "@/lib/motion/prefers-reduced-motion";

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

    // Reveal targets live inside streamed <Suspense> boundaries that React
    // hydrates selectively — after this parent effect fires. Writing GSAP's
    // inline styles onto them before they hydrate makes the server HTML (no
    // style) mismatch the mutated DOM. Wait two frames so hydration finishes
    // first; CSS keeps the targets hidden until then, so there's no flash.
    const start = () => {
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
              scrollTrigger: {
                trigger: container,
                start: "top 87%",
                once: true,
              },
            },
          );
        });
      }, root);

      root.dataset.motion = "ready";
      ScrollTrigger.refresh();
    };

    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(start);
    });

    return () => {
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
