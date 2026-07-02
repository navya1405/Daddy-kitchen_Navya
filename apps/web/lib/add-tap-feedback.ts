"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Base class — pair with `data-add-tap="active"` for the click spring + sheen. */
export const ADD_TAP_BTN_CLASS = "add-tap-btn";

/** Lighter variant for increment (+) controls inside steppers. */
export const ADD_TAP_BTN_LIGHT_CLASS = "add-tap-btn-light";

const DEFAULT_DURATION_MS = 400;

export function useAddTapFeedback(durationMs = DEFAULT_DURATION_MS) {
  const [active, setActive] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const trigger = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setActive(true);
    timeoutRef.current = setTimeout(() => {
      setActive(false);
      timeoutRef.current = null;
    }, durationMs);
  }, [durationMs]);

  useEffect(
    () => () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    },
    [],
  );

  return {
    active,
    trigger,
    tapProps: {
      "data-add-tap": active ? ("active" as const) : undefined,
    },
  };
}
