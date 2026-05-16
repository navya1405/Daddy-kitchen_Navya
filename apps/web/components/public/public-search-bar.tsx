"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Search } from "lucide-react";

const DEBOUNCE_MS = 150;
const SEARCH_PATH = "/search";

/**
 * Sticky public search bar. Typing instantly navigates to `/search?q=…`,
 * preserving the current mode (`quick`/`date`/`slot`) so the result list and
 * any sibling controls (pre-order row, mode badge) stay in sync.
 */
export function PublicSearchBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const urlQ = searchParams.get("q") ?? "";
  const [value, setValue] = useState(urlQ);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (pathname === SEARCH_PATH) setValue(urlQ);
  }, [pathname, urlQ]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function buildTarget(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (next) params.set("q", next);
    else params.delete("q");
    const qs = params.toString();
    return qs ? `${SEARCH_PATH}?${qs}` : SEARCH_PATH;
  }

  function scheduleNavigate(next: string) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const target = buildTarget(next);
      startTransition(() => {
        if (pathname === SEARCH_PATH) router.replace(target, { scroll: false });
        else router.push(target, { scroll: false });
      });
    }, DEBOUNCE_MS);
  }

  return (
    <form
      action={SEARCH_PATH}
      onSubmit={(e) => {
        e.preventDefault();
        if (debounceRef.current) clearTimeout(debounceRef.current);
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
            scheduleNavigate(e.target.value);
          }}
          placeholder="Search dishes, kitchens, categories…"
          className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          aria-label="Search"
        />
      </label>
    </form>
  );
}
