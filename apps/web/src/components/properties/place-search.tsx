"use client";
import type { PlaceSuggestion } from "@niveshghar/api/rera/types";
import { Button } from "@niveshghar/ui/components/button";
import {
  InputGroupAddon,
  InputGroupButton,
} from "@niveshghar/ui/components/input-group";
import {
  Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxList,
} from "@niveshghar/ui/components/combobox";
import { useQuery } from "@tanstack/react-query";
import { Loader2Icon, LocateFixedIcon, MapPinIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { queryClient, trpc } from "@/utils/trpc";

import { useDebounced } from "./use-debounced";
import { useMyLocation } from "./use-my-location";

export type Place = PlaceSuggestion;

const DEBOUNCE_MS = 200;
const MIN_LENGTH = 2;
const MAX_LENGTH = 80;
/** Place names barely change, so a repeated search need not ask the server again. */
const STALE_MS = 60 * 60_000;

/** Moves the map to a place. It does not filter projects: the map loads whatever is in view once it lands. */
export default function PlaceSearch({ onPick, onClear }: { onPick: (place: Place) => void; onClear: () => void }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const query = text.trim();
  const term = useDebounced(query, DEBOUNCE_MS);

  const suggestions = useQuery({
    ...trpc.rera.places.queryOptions({ query: term }),
    enabled: open && term.length >= MIN_LENGTH,
    staleTime: STALE_MS,
    retry: false,
  });
  const places = query.length >= MIN_LENGTH ? (suggestions.data?.places ?? []) : [];
  // The list on screen belongs to exactly what is in the box.
  const current = term === query && !suggestions.isFetching;
  const items = current ? places : [];

  const pick = (place: Place) => {
    setText(place.name);
    setOpen(false);
    onPick(place);
  };

  const clear = () => {
    setText("");
    setOpen(false);
    onClear();
  };

  const { locating, locate } = useMyLocation(pick);

  // Enter straight after typing must not wait for the pause, or pick from an older list.
  const submit = async () => {
    if (query.length < MIN_LENGTH) return;
    try {
      const result = await queryClient.fetchQuery({
        ...trpc.rera.places.queryOptions({ query }),
        staleTime: STALE_MS,
      });
      if (result.places[0]) pick(result.places[0]);
      else setOpen(true);
    } catch {
      setOpen(true);
    }
  };

  return (
    <div className="absolute top-3 left-12 z-[1000] flex w-[calc(18rem+2.25rem)] max-w-[calc(100%-3.75rem)] items-start gap-1 max-md:hidden">
      <div className="min-w-0 flex-1 shadow-md">
        <Combobox items={items} filter={null} autoHighlight
          inputValue={text} open={open && query.length >= MIN_LENGTH}
          itemToStringLabel={(place: Place) => place.name}
          itemToStringValue={(place: Place) => place.id}
          onOpenChange={setOpen}
          onInputValueChange={(value, event) => {
            if (event.reason !== "input-change") return;
            setText(value);
            setOpen(true);
          }}
          onValueChange={(place) => { if (place) pick(place); }}>
          <ComboboxInput showTrigger={false} className="w-full bg-background dark:bg-background"
            maxLength={MAX_LENGTH} onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing && !e.currentTarget.getAttribute("aria-activedescendant")) {
                e.preventDefault();
                void submit();
              }
            }}
            placeholder="Go to a place, e.g. Bopal…" spellCheck={false} aria-label="Go to a place in Gujarat">
            <InputGroupAddon>
              {suggestions.isFetching ? <Loader2Icon className="animate-spin" /> : <MapPinIcon />}
            </InputGroupAddon>
            {text && <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="Clear place" onClick={clear}><XIcon /></InputGroupButton>
            </InputGroupAddon>}
          </ComboboxInput>
          <ComboboxContent className="w-72">
            {items.length > 0 && suggestions.data?.closeMatch && (
              <p className="px-2 pt-2 text-xs text-muted-foreground">Closest spellings</p>
            )}
            <ComboboxList>
              {(place: Place) => (
                <ComboboxItem key={place.id} value={place}>
                  <span className="flex flex-col gap-0.5">
                    <span className="font-medium">{place.name}</span>
                    <span className="text-[11px] text-muted-foreground capitalize">
                      {[place.kind, place.context].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </ComboboxItem>
              )}
            </ComboboxList>
            {!items.length && <p role="status" className="p-2 text-xs text-muted-foreground">
              {suggestions.isError ? "Could not search places. Try again in a moment."
                : current ? "No place found in Gujarat." : "Searching…"}
            </p>}
          </ComboboxContent>
        </Combobox>
      </div>
      <Button
        variant="outline"
        size="icon"
        className="bg-background shadow-md hover:bg-muted dark:bg-background dark:hover:bg-muted"
        aria-label="Show projects near my location"
        title="Show projects near my location"
        disabled={locating}
        onClick={locate}
      >
        {locating ? <Loader2Icon className="animate-spin" /> : <LocateFixedIcon />}
      </Button>
    </div>
  );
}
