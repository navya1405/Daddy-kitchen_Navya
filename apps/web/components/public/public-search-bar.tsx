"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Search } from "lucide-react";

const SEARCH_PATH = "/search";

/**
 * Sticky public search bar. Typing is local; submit moves to `/search?q=…`.
 */
export function PublicSearchBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const urlQ = searchParams.get("q") ?? "";
  const [value, setValue] = useState(urlQ);
  const isHomePath = pathname === "/";

  useEffect(() => {
    if (pathname === SEARCH_PATH) setValue(urlQ);
  }, [pathname, urlQ]);

  function buildTarget(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (next) params.set("q", next);
    else params.delete("q");
    params.delete("quick");
    if (!params.get("mode")) params.set("mode", "delivery");
    const qs = params.toString();
    return qs ? `${SEARCH_PATH}?${qs}` : SEARCH_PATH;
  }

  if (!isHomePath) return null;

  return (
    <form
      action={SEARCH_PATH}
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(() => {
            router.push(buildTarget(value), { scroll: false });
          });
      }}
      className="mx-auto flex w-full max-w-6xl items-center px-4 pb-2 sm:px-6"
      role="search"
    >
      <label className="flex h-11 w-full items-center gap-3 rounded-full border border-border bg-muted/40 px-4 shadow-sm transition-colors focus-within:border-primary/40 focus-within:bg-background focus-within:ring-2 focus-within:ring-primary/20">
        <Search
          className="size-[1.125rem] shrink-0 text-muted-foreground"
          strokeWidth={2.25}
          aria-hidden
        />
        <input
          type="search"
          name="q"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
          }}
          placeholder="Search dishes, kitchens, categories…"
          className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          aria-label="Search"
        />
      </label>
    </form>
  );
}
