"use client";

import { useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { useRuntime } from "@/providers/runtime-provider";
import { useAutocompleteSuggestions } from "@/hooks/use-autocomplete-suggestions";
import {
  mapLocaleForMarket,
  parseGoogleAddressComponents,
  type MapCoords,
  type ParsedMapAddress,
} from "@/lib/maps/address-components";
import { cn } from "@/lib/utils";

type PlaceAutocompleteProps = {
  /** Fired when a prediction is chosen and its details resolve. */
  onSelect: (coords: MapCoords, address: ParsedMapAddress) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
};

/**
 * Address search box backed by the Places (New) Autocomplete Data API. On
 * selection it fetches the place's location + address components and hands them
 * to the caller for pin placement and field autofill. Requires a <MapsProvider>.
 */
export function PlaceAutocomplete({
  onSelect,
  placeholder,
  className,
  disabled,
}: PlaceAutocompleteProps) {
  const runtime = useRuntime();
  const locale = useMemo(
    () => mapLocaleForMarket(runtime.market),
    [runtime.market],
  );

  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const blurTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { suggestions, resetSession } = useAutocompleteSuggestions(input, {
    includedRegionCodes: [locale.regionCode],
  });

  async function handleSelect(
    suggestion: google.maps.places.AutocompleteSuggestion,
  ) {
    const prediction = suggestion.placePrediction;
    if (!prediction) return;

    setOpen(false);
    setInput(prediction.text?.text ?? "");

    try {
      const place = prediction.toPlace();
      await place.fetchFields({
        fields: ["location", "addressComponents", "formattedAddress"],
      });
      if (!place.location) return;
      const address: ParsedMapAddress = {
        ...parseGoogleAddressComponents(place.addressComponents ?? []),
        formattedAddress: place.formattedAddress ?? undefined,
      };
      onSelect(
        { lat: place.location.lat(), lng: place.location.lng() },
        address,
      );
    } finally {
      resetSession();
    }
  }

  const showList = open && suggestions.length > 0;

  return (
    <div className={cn("relative", className)}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={input}
          disabled={disabled}
          onChange={(event) => {
            setInput(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            // Delay so a click on a suggestion still registers.
            blurTimeout.current = setTimeout(() => setOpen(false), 150);
          }}
          placeholder={placeholder ?? "Search for your address"}
          className="pl-9"
          autoComplete="off"
        />
      </div>
      {showList ? (
        <ul className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-md">
          {suggestions.map((suggestion) => {
            const prediction = suggestion.placePrediction;
            if (!prediction) return null;
            return (
              <li key={prediction.placeId}>
                <button
                  type="button"
                  onMouseDown={(event) => {
                    // Prevent input blur from closing the list before the click.
                    event.preventDefault();
                    if (blurTimeout.current) clearTimeout(blurTimeout.current);
                  }}
                  onClick={() => void handleSelect(suggestion)}
                  className="flex w-full flex-col items-start rounded-md px-3 py-2 text-left text-sm transition hover:bg-muted"
                >
                  <span className="font-medium text-foreground">
                    {prediction.mainText?.text ?? prediction.text?.text}
                  </span>
                  {prediction.secondaryText?.text ? (
                    <span className="text-xs text-muted-foreground">
                      {prediction.secondaryText.text}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
