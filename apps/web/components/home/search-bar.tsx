"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, X, Clock, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { usePreferencesStore } from "@/stores/user-preferences";

interface SearchBarProps {
  /** Placeholder text */
  placeholder?: string;
  /** Style variant */
  variant?: "default" | "hero";
  /** Auto focus on mount */
  autoFocus?: boolean;
  /** Additional className */
  className?: string;
}

/**
 * SearchBar - Search input with recent searches dropdown
 */
export function SearchBar({
  placeholder = "Search dishes, kitchens...",
  variant = "default",
  autoFocus = false,
  className,
}: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [isFocused, setIsFocused] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const { recentSearches, addRecentSearch, clearRecentSearches } =
    usePreferencesStore();

  const showDropdown = isFocused && recentSearches.length > 0 && !query;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      addRecentSearch(query.trim());
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      setQuery("");
      inputRef.current?.blur();
    }
  };

  const handleRecentClick = (search: string) => {
    addRecentSearch(search);
    router.push(`/search?q=${encodeURIComponent(search)}`);
    setQuery("");
    inputRef.current?.blur();
  };

  const handleClear = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  const isHero = variant === "hero";

  return (
    <div className={cn("relative", className)}>
      <form onSubmit={handleSubmit}>
        <div
          className={cn(
            "relative flex items-center transition-all",
            isHero
              ? "rounded-xl bg-white shadow-lg"
              : "rounded-lg border border-input bg-background shadow-sm focus-within:border-primary focus-within:ring-2 focus-within:ring-ring",
          )}
        >
          <Search
            className={cn(
              "absolute left-4 size-5",
              isHero ? "text-muted-foreground" : "text-muted-foreground",
            )}
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => {
              // Delay to allow click on dropdown items
              setTimeout(() => setIsFocused(false), 200);
            }}
            placeholder={placeholder}
            autoFocus={autoFocus}
            className={cn(
              "w-full bg-transparent outline-none placeholder:text-muted-foreground",
              isHero
                ? "h-14 pl-12 pr-4 text-base sm:h-16 sm:text-lg"
                : "h-11 pl-11 pr-4 text-sm",
            )}
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-14 p-1 text-muted-foreground hover:text-foreground sm:right-16"
            >
              <X className="size-4" />
            </button>
          )}
          <Button
            type="submit"
            size={isHero ? "lg" : "sm"}
            className={cn(
              "absolute right-2",
              isHero && "h-10 px-4 sm:h-12 sm:px-6",
            )}
          >
            <span className="hidden sm:inline">Search</span>
            <ArrowRight className="size-4 sm:hidden" />
          </Button>
        </div>
      </form>

      {/* Recent searches dropdown */}
      {showDropdown && (
        <div
          className={cn(
            "absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-xl border bg-background shadow-lg",
            isHero && "border-0 shadow-xl",
          )}
        >
          <div className="flex items-center justify-between border-b px-4 py-2">
            <span className="text-xs font-medium text-muted-foreground">
              Recent searches
            </span>
            <button
              type="button"
              onClick={clearRecentSearches}
              className="text-xs text-primary hover:underline"
            >
              Clear all
            </button>
          </div>
          <ul className="py-1">
            {recentSearches.slice(0, 5).map((search) => (
              <li key={search}>
                <button
                  type="button"
                  onClick={() => handleRecentClick(search)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-muted"
                >
                  <Clock className="size-4 text-muted-foreground" />
                  <span>{search}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
