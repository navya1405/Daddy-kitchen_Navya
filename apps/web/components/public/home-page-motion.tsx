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
const REVEAL_DURATION = 0.5;
const REVEAL_Y = 16;
const STAGGER = 0.05;

type HomePageMotionProps = {
  children: ReactNode;
};

/**
 * Progressive-enhancement reveal for the home page.
 *
 * Design goals (learned the hard way):
 * - Content is VISIBLE by default. The reveal must never be able to strand the
 *   catalog at opacity:0 - a blank home page. The CSS hide only applies while
 *   `data-motion="armed"` is set, and JS sets that only when it is actively
 *   about to reveal the nodes. If GSAP never runs, nothing is armed and
 *   everything stays visible.
 * - It must not mutate server-rendered catalog nodes until their Suspense
 *   boundary has hydrated. React 19/Next 16 will warn if GSAP writes styles or
 *   marker attributes before selective hydration reaches those nodes.
 * - It must handle content that arrives AFTER the initial scan. A
 *   MutationObserver reveals any freshly added `[data-home-reveal]` /
 *   `[data-home-stagger]` nodes, while WeakSets stop duplicate processing
 *   without adding React-invisible DOM attributes.
 */
export function HomePageMotion({ children }: HomePageMotionProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {}, root);
    let refreshRaf = 0;
    let scanRaf = 0;
    const revealedSections = new WeakSet<HTMLElement>();
    const revealedStaggers = new WeakSet<HTMLElement>();

    const scheduleRefresh = () => {
      cancelAnimationFrame(refreshRaf);
      refreshRaf = requestAnimationFrame(() => ScrollTrigger.refresh());
    };

    const revealSection = (section: HTMLElement) => {
      if (revealedSections.has(section)) return;
      revealedSections.add(section);
      ctx.add(() => {
        gsap.fromTo(
          section,
          { opacity: 0, y: REVEAL_Y },
          {
            opacity: 1,
            y: 0,
            duration: REVEAL_DURATION,
            ease: REVEAL_EASE,
            immediateRender: false,
            scrollTrigger: { trigger: section, start: "top 92%", once: true },
          },
        );
      });
    };

    const revealStagger = (container: HTMLElement) => {
      if (revealedStaggers.has(container)) return;
      const items = gsap.utils.toArray<HTMLElement>(
        container.querySelectorAll("[data-home-stagger-item]"),
      );
      if (items.length === 0) return;
      revealedStaggers.add(container);
      ctx.add(() => {
        gsap.fromTo(
          items,
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.46,
            stagger: STAGGER,
            ease: REVEAL_EASE,
            immediateRender: false,
            scrollTrigger: { trigger: container, start: "top 90%", once: true },
          },
        );
      });
    };

    const scan = () => {
      root
        .querySelectorAll<HTMLElement>("[data-home-reveal]")
        .forEach(revealSection);
      root
        .querySelectorAll<HTMLElement>("[data-home-stagger]")
        .forEach(revealStagger);
      scheduleRefresh();
    };

    const scheduleScan = () => {
      if (!root.querySelector(HOME_CATALOG_READY_SELECTOR)) return;
      window.removeEventListener(HOME_CATALOG_READY_EVENT, scheduleScan);
      root.dataset.motion = "armed";
      cancelAnimationFrame(scanRaf);
      scanRaf = requestAnimationFrame(scan);
    };

    window.addEventListener(HOME_CATALOG_READY_EVENT, scheduleScan);
    scheduleScan();

    // Reveal anything React adds later (streamed catalog, mode-switch re-render).
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(scanRaf);
      scanRaf = requestAnimationFrame(scheduleScan);
    });
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      window.removeEventListener(HOME_CATALOG_READY_EVENT, scheduleScan);
      observer.disconnect();
      cancelAnimationFrame(refreshRaf);
      cancelAnimationFrame(scanRaf);
      ctx.revert();
      delete root.dataset.motion;
    };
  }, []);

  return (
    <div ref={rootRef} className="home-motion-root">
      {children}
    </div>
  );
}
