"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  type ReactNode,
} from "react";
import gsap from "gsap";

import { prefersReducedMotion } from "@/lib/motion/prefers-reduced-motion";
import {
  PUBLIC_QUICK_MODES,
  PUBLIC_QUICK_TAB_OPTIONS,
  type PublicQuickMode,
} from "@/lib/public-quick-mode";

export const FULFILLMENT_MOTION = {
  indicatorDuration: 0.38,
  indicatorEase: "power3.out",
  copyDuration: 0.28,
  copyStagger: 0.035,
  copyDrift: 10,
  copyEase: "power3.out",
} as const;

function modeIndex(mode: PublicQuickMode) {
  return PUBLIC_QUICK_MODES.indexOf(mode);
}

function modeDirection(from: PublicQuickMode, to: PublicQuickMode): 1 | -1 {
  const fromIdx = modeIndex(from);
  const toIdx = modeIndex(to);
  if (toIdx === fromIdx) return 1;
  return toIdx > fromIdx ? 1 : -1;
}

type IndicatorMetrics = {
  x: number;
  width: number;
  height: number;
};

type FulfillmentMotionContextValue = {
  registerIndicator: (node: HTMLDivElement | null) => void;
  registerTablist: (node: HTMLDivElement | null) => void;
  registerTab: (mode: PublicQuickMode, node: HTMLButtonElement | null) => void;
  positionIndicator: (mode: PublicQuickMode, animate: boolean) => void;
  transitionToMode: (mode: PublicQuickMode, onSwap: () => void) => void;
  syncMode: (mode: PublicQuickMode) => void;
  consumeEnterDirection: () => number | null;
  markMounted: () => void;
};

const FulfillmentMotionContext =
  createContext<FulfillmentMotionContextValue | null>(null);

export function useFulfillmentMotion() {
  const ctx = useContext(FulfillmentMotionContext);
  if (!ctx) {
    throw new Error(
      "useFulfillmentMotion must be used within HomeFulfillmentMotionProvider",
    );
  }
  return ctx;
}

export function HomeFulfillmentMotionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const indicatorRef = useRef<HTMLDivElement | null>(null);
  const tablistRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef(new Map<PublicQuickMode, HTMLButtonElement>());
  const currentModeRef = useRef<PublicQuickMode>("delivery");
  const hasMountedRef = useRef(false);
  const isIndicatorAnimatingRef = useRef(false);
  const pendingEnterDirectionRef = useRef<number | null>(null);

  const measureIndicator = useCallback(
    (mode: PublicQuickMode): IndicatorMetrics | null => {
      const list = tablistRef.current;
      const tab = tabRefs.current.get(mode);
      if (!list || !tab) return null;

      const listRect = list.getBoundingClientRect();
      const tabRect = tab.getBoundingClientRect();
      return {
        x: tabRect.left - listRect.left,
        width: tabRect.width,
        height: tabRect.height,
      };
    },
    [],
  );

  const updateTabLabels = useCallback((activeMode: PublicQuickMode) => {
    PUBLIC_QUICK_TAB_OPTIONS.forEach((opt) => {
      const tab = tabRefs.current.get(opt.quick);
      if (!tab) return;
      const active = opt.quick === activeMode;

      if (prefersReducedMotion()) return;

      gsap.to(tab, {
        color: active
          ? "var(--primary-foreground)"
          : "var(--muted-foreground)",
        duration: 0.25,
        ease: "power2.out",
        overwrite: "auto",
      });
    });
  }, []);

  const positionIndicator = useCallback(
    (mode: PublicQuickMode, animate: boolean) => {
      const indicator = indicatorRef.current;
      const metrics = measureIndicator(mode);
      if (!indicator || !metrics) return;

      if (animate && hasMountedRef.current && !prefersReducedMotion()) {
        isIndicatorAnimatingRef.current = true;
        gsap.to(indicator, {
          x: metrics.x,
          width: metrics.width,
          height: metrics.height,
          duration: FULFILLMENT_MOTION.indicatorDuration,
          ease: FULFILLMENT_MOTION.indicatorEase,
          overwrite: "auto",
          force3D: true,
          onComplete: () => {
            isIndicatorAnimatingRef.current = false;
          },
          onInterrupt: () => {
            isIndicatorAnimatingRef.current = false;
          },
        });
        return;
      }

      if (isIndicatorAnimatingRef.current) return;

      gsap.set(indicator, {
        x: metrics.x,
        width: metrics.width,
        height: metrics.height,
        force3D: true,
      });
    },
    [measureIndicator],
  );

  const syncMode = useCallback(
    (mode: PublicQuickMode) => {
      currentModeRef.current = mode;
      updateTabLabels(mode);
    },
    [updateTabLabels],
  );

  const transitionToMode = useCallback(
    (target: PublicQuickMode, onSwap: () => void) => {
      const from = currentModeRef.current;
      if (from === target) return;

      pendingEnterDirectionRef.current = modeDirection(from, target);
      currentModeRef.current = target;
      updateTabLabels(target);

      // Navigate/load the new mode's content immediately — it must NEVER wait on
      // the indicator animation. Gating the swap behind onComplete made tab
      // switches feel dead (and could drop the swap entirely if the tween was
      // interrupted). The indicator slides alongside as pure decoration.
      onSwap();

      const indicator = indicatorRef.current;
      const metrics = measureIndicator(target);

      if (
        hasMountedRef.current &&
        !prefersReducedMotion() &&
        indicator &&
        metrics
      ) {
        isIndicatorAnimatingRef.current = true;
        gsap.to(indicator, {
          x: metrics.x,
          width: metrics.width,
          height: metrics.height,
          duration: FULFILLMENT_MOTION.indicatorDuration,
          ease: FULFILLMENT_MOTION.indicatorEase,
          overwrite: "auto",
          force3D: true,
          onComplete: () => {
            isIndicatorAnimatingRef.current = false;
          },
          onInterrupt: () => {
            isIndicatorAnimatingRef.current = false;
          },
        });
        return;
      }

      positionIndicator(target, false);
    },
    [measureIndicator, positionIndicator, updateTabLabels],
  );

  const consumeEnterDirection = useCallback(() => {
    const dir = pendingEnterDirectionRef.current;
    pendingEnterDirectionRef.current = null;
    return dir;
  }, []);

  const value: FulfillmentMotionContextValue = {
    registerIndicator: (node) => {
      indicatorRef.current = node;
    },
    registerTablist: (node) => {
      tablistRef.current = node;
    },
    registerTab: (mode, node) => {
      if (node) tabRefs.current.set(mode, node);
      else tabRefs.current.delete(mode);
    },
    positionIndicator,
    transitionToMode,
    syncMode,
    consumeEnterDirection,
    markMounted: () => {
      hasMountedRef.current = true;
    },
  };

  return (
    <FulfillmentMotionContext.Provider value={value}>
      {children}
    </FulfillmentMotionContext.Provider>
  );
}
