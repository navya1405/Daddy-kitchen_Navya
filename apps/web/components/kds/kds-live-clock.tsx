"use client";

import { useEffect, useState } from "react";

function formatHm(d: Date) {
  return d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function KdsLiveClock({
  className,
}: {
  className?: string;
}) {
  const [tick, setTick] = useState<number | null>(null);

  useEffect(() => {
    setTick(Date.now());
    const id = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (tick === null) {
    return <time className={className} suppressHydrationWarning />;
  }

  return (
    <time
      className={className}
      dateTime={new Date(tick).toISOString()}
      suppressHydrationWarning
    >
      {formatHm(new Date(tick))}
    </time>
  );
}

export function formatDuration(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function useLiveSeconds(initial: number) {
  const [seconds, setSeconds] = useState(initial);

  useEffect(() => {
    setSeconds(initial);
  }, [initial]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSeconds((value) => value + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return seconds;
}
