"use client";

import { useEffect, useState } from "react";

/** Milliseconds remaining until `etaAt`; updates every second. */
export function useEtaMs(etaAt: number | null | undefined): number {
  const [ms, setMs] = useState(0);

  useEffect(() => {
    if (!etaAt) {
      setMs(0);
      return;
    }
    const tick = () => setMs(Math.max(0, etaAt - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [etaAt]);

  return ms;
}
