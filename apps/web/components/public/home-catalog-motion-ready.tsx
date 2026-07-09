"use client";

import { useEffect, useRef } from "react";

const HOME_CATALOG_READY_EVENT = "home-catalog-motion-ready";
const HOME_CATALOG_READY_SELECTOR = '[data-home-catalog-motion-ready="true"]';

export function HomeCatalogMotionReady() {
  const markerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.dataset.homeCatalogMotionReady = "true";
    }
    window.dispatchEvent(new Event(HOME_CATALOG_READY_EVENT));
  }, []);

  return <span ref={markerRef} hidden aria-hidden="true" />;
}

export { HOME_CATALOG_READY_EVENT, HOME_CATALOG_READY_SELECTOR };
