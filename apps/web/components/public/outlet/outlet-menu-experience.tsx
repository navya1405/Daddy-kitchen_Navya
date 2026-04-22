"use client";

import Link from "next/link";
import {
  startTransition,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { OutletMenu } from "@/lib/public-api";

import { FloatingCartBar } from "./floating-cart-bar";
import { KitchenHeader } from "./kitchen-header";
import { MenuCategoryNav } from "./menu-category-nav";
import { MenuFilters } from "./menu-filters";
import { MenuItemDetail } from "./menu-item-detail";
import { MenuSection } from "./menu-section";
import type { EnrichedMenuItem, MenuDiet } from "./types";
import { buildHeroStats, buildOutletSections } from "./utils";

type OutletMenuExperienceProps = {
  outletMenu: OutletMenu;
  locale: string;
};

const FAVORITES_STORAGE_KEY = "dk-favorite-outlets";

function loadFavoriteOutlets() {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function OutletMenuExperience({
  outletMenu,
  locale,
}: OutletMenuExperienceProps) {
  const menuAnchorRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState("");
  const [diet, setDiet] = useState<MenuDiet | "all">("all");
  const [topRatedOnly, setTopRatedOnly] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<EnrichedMenuItem | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);

  const deferredQuery = useDeferredValue(query);
  const normalizedQuery = deferredQuery.trim().toLowerCase();

  const allSections = useMemo(
    () => buildOutletSections(outletMenu),
    [outletMenu],
  );
  const heroStats = useMemo(
    () => buildHeroStats(outletMenu, locale),
    [locale, outletMenu],
  );

  const filteredSections = useMemo(() => {
    return allSections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => {
          const matchesQuery =
            normalizedQuery.length === 0 ||
            `${item.name} ${item.description ?? ""} ${item.kitchen.name} ${item.category.name}`
              .toLowerCase()
              .includes(normalizedQuery);
          const matchesDiet = diet === "all" || item.diet === diet;
          const matchesRating = !topRatedOnly || item.rating >= 4.5;

          return matchesQuery && matchesDiet && matchesRating;
        }),
      }))
      .filter((section) => section.items.length > 0);
  }, [allSections, diet, normalizedQuery, topRatedOnly]);

  const navSections = filteredSections.length > 0 ? filteredSections : allSections;
  const resultCount = filteredSections.reduce(
    (sum, section) => sum + section.items.length,
    0,
  );
  const hasActiveFilters =
    query.trim().length > 0 || diet !== "all" || topRatedOnly;

  useEffect(() => {
    const favoriteOutlets = loadFavoriteOutlets();
    setIsFavorite(favoriteOutlets.includes(outletMenu.outlet.code));
  }, [outletMenu.outlet.code]);

  useEffect(() => {
    setActiveSectionId(filteredSections[0]?.id ?? null);
  }, [filteredSections]);

  useEffect(() => {
    if (filteredSections.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (visibleEntry?.target.id) {
          setActiveSectionId(visibleEntry.target.id);
        }
      },
      {
        rootMargin: "-28% 0px -58% 0px",
        threshold: [0.1, 0.2, 0.35],
      },
    );

    for (const section of filteredSections) {
      const element = document.getElementById(section.id);

      if (element) {
        observer.observe(element);
      }
    }

    return () => observer.disconnect();
  }, [filteredSections]);

  const handleBrowseMenu = () => {
    menuAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSelectSection = (sectionId: string) => {
    setActiveSectionId(sectionId);
    document
      .getElementById(sectionId)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleToggleFavorite = () => {
    const favoriteOutlets = loadFavoriteOutlets();
    const nextFavorites = favoriteOutlets.includes(outletMenu.outlet.code)
      ? favoriteOutlets.filter((code) => code !== outletMenu.outlet.code)
      : [...favoriteOutlets, outletMenu.outlet.code];

    window.localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify(nextFavorites),
    );
    setIsFavorite(nextFavorites.includes(outletMenu.outlet.code));
  };

  const resetFilters = () => {
    startTransition(() => {
      setQuery("");
      setDiet("all");
      setTopRatedOnly(false);
    });
  };

  return (
    <>
      <div className="bg-[linear-gradient(180deg,theme(colors.surface-warm),theme(colors.background)_28%,theme(colors.background))]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-5 lg:px-8">
          <Button variant="ghost" size="sm" asChild className="w-fit rounded-full">
            <Link href="/">
              <ArrowLeft data-icon="inline-start" />
              Back to home
            </Link>
          </Button>

          <KitchenHeader
            outlet={outletMenu.outlet}
            stats={heroStats}
            isFavorite={isFavorite}
            onToggleFavorite={handleToggleFavorite}
            onBrowseMenu={handleBrowseMenu}
          />
        </div>
      </div>

      <div
        ref={menuAnchorRef}
        className="sticky top-16 z-30 border-y border-border/70 bg-background/95 backdrop-blur-sm"
      >
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-4 sm:px-5 lg:px-8">
          <MenuCategoryNav
            query={query}
            onQueryChange={(value) =>
              startTransition(() => {
                setQuery(value);
              })
            }
            sections={navSections}
            activeSectionId={activeSectionId}
            resultCount={resultCount}
            onSelectSection={handleSelectSection}
          />
          <MenuFilters
            diet={diet}
            topRatedOnly={topRatedOnly}
            onDietChange={setDiet}
            onToggleTopRated={() => setTopRatedOnly((current) => !current)}
            onReset={resetFilters}
            hasActiveFilters={hasActiveFilters}
          />
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-8 pb-32 sm:px-5 lg:px-8">
        {filteredSections.length === 0 ? (
          <Card className="border-border/70 bg-card shadow-sm shadow-black/5">
            <CardContent className="flex flex-col items-start gap-4 p-6">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">
                  No dishes match these filters
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Clear the current search or filters to return to the full menu.
                </p>
              </div>
              <Button onClick={resetFilters} className="rounded-full">
                Reset filters
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-8">
            {filteredSections.map((section, index) => (
              <div key={section.id} className="grid gap-8">
                {index > 0 ? <Separator /> : null}
                <MenuSection
                  section={section}
                  locale={locale}
                  outletCode={outletMenu.outlet.code}
                  outletName={outletMenu.outlet.name}
                  onOpenDetail={setSelectedItem}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <MenuItemDetail
        item={selectedItem}
        locale={locale}
        open={selectedItem !== null}
        outletCode={outletMenu.outlet.code}
        outletName={outletMenu.outlet.name}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedItem(null);
          }
        }}
      />
      <FloatingCartBar outletCode={outletMenu.outlet.code} locale={locale} />
    </>
  );
}
