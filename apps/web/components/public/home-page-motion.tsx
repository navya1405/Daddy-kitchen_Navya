"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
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

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    if (prefersReducedMotion()) {
      root.dataset.motion = "ready";
      return;
    }

    root.dataset.motion = "pending";

    const ctx = gsap.context(() => {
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

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <div ref={rootRef} className="home-motion-root" data-motion="pending">
      {children}
    </div>
  );
}
