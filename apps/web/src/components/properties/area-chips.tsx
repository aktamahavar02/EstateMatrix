"use client";
import { Button } from "@niveshghar/ui/components/button";
import {
  Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxList,
} from "@niveshghar/ui/components/combobox";
import { useQuery } from "@tanstack/react-query";
import { CheckIcon, PlusIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { trpc } from "@/utils/trpc";

import { AREA_SHORTCUTS } from "./constants";
import { useDebounced } from "./use-debounced";

/** The API takes at most this many areas, each at most this long. */
const MAX_AREAS = 10;
const MAX_AREA_LENGTH = 40;
const MIN_LENGTH = 2;
const DEBOUNCE_MS = 200;
/** Area names barely change, so a repeated search need not ask the server again. */
const STALE_MS = 60 * 60_000;

/**
 * Areas to narrow the results to, any number at once: the common ones, plus any the user typed in.
 * A typed area shows only while picked, so turning it off removes it.
 */
export default function AreaChips({
  areas,
  onChange,
  className,
}: {
  areas: string[];
  onChange: (areas: string[]) => void;
  className?: string;
}) {
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  const has = (a: string) => areas.some((x) => x.toLowerCase() === a.toLowerCase());
  const query = text.trim();
  const term = useDebounced(query, DEBOUNCE_MS);
  const suggestions = useQuery({
    ...trpc.rera.areas.queryOptions({ query: term }),
    enabled: adding && term.length >= MIN_LENGTH,
    staleTime: STALE_MS,
    retry: false,
  });
  // Areas already picked are not offered again; the same name can come from two districts, so keep the first.
  const offered = (query.length >= MIN_LENGTH ? (suggestions.data?.places ?? []) : [])
    .map((p) => p.name)
    .filter((n, i, all) => !has(n) && all.indexOf(n) === i);
  const matches = term === query ? offered : [];
  const items = query && !has(query) && !matches.some((n) => n.toLowerCase() === query.toLowerCase())
    ? [...matches, query] : matches;
  const shown = [...AREA_SHORTCUTS, ...areas.filter((a) => !AREA_SHORTCUTS.some((s) => s.toLowerCase() === a.toLowerCase()))];

  // Enter takes the highlighted suggestion; with none, what was typed.
  const add = (picked?: string) => {
    const area = (picked ?? text).trim().replace(/\s+/g, " ");
    if (area && !has(area) && areas.length < MAX_AREAS) onChange([...areas, area]);
    setText("");
    setAdding(false);
  };

  return (
    <div className={className} role="group" aria-label="Areas">
      {shown.map((s) => {
        const on = has(s);
        const typed = !AREA_SHORTCUTS.includes(s);
        return (
          <Button
            key={s}
            variant={on ? "default" : "outline"}
            size="xs"
            disabled={!on && areas.length >= MAX_AREAS}
            aria-pressed={on}
            onClick={() => onChange(on ? areas.filter((a) => a.toLowerCase() !== s.toLowerCase()) : [...areas, s])}
          >
            {on && !typed && <CheckIcon data-icon="inline-start" />}
            {s}
            {typed && <XIcon data-icon="inline-end" aria-label="Remove" />}
          </Button>
        );
      })}
      {adding ? (
        <Combobox<string> items={items} filter={null} inputValue={text} autoHighlight
          onInputValueChange={(value, event) => {
            if (event.reason === "input-change") setText(value);
          }}
          onValueChange={(name) => { if (name) add(name); }}
          onOpenChange={(open, event) => {
            if (!open && event.reason === "escape-key") add("");
          }}>
          <ComboboxInput autoFocus className="h-7 w-44" showTrigger={false}
            maxLength={MAX_AREA_LENGTH} placeholder="Area, e.g. Shela" aria-label="Add an area"
            spellCheck={false}
            onBlur={() => add()}
            onKeyDown={(e) => {
              if (e.key === "Escape") { e.stopPropagation(); add(""); }
              if (e.key === "Enter" && !e.nativeEvent.isComposing && !e.currentTarget.getAttribute("aria-activedescendant")) {
                e.preventDefault();
                add(matches[0]);
              }
            }}
          />
          {items.length > 0 && (
            <ComboboxContent className="w-56">
              <ComboboxList>
                {(name: string) => {
                  const place = suggestions.data?.places.find((p) => p.name === name);
                  return (
                    <ComboboxItem key={name} value={name}>
                      <span className="flex flex-col">
                        <span className="font-medium">{place ? name : `Add “${name}”`}</span>
                        {place && <span className="text-[11px] text-muted-foreground capitalize">
                          {[place.kind, place.context].filter(Boolean).join(" · ")}
                        </span>}
                      </span>
                    </ComboboxItem>
                  );
                }}
              </ComboboxList>
            </ComboboxContent>
          )}
        </Combobox>
      ) : (
        areas.length < MAX_AREAS && (
          <Button variant="ghost" size="xs" onClick={() => setAdding(true)}>
            <PlusIcon data-icon="inline-start" />
            Add area
          </Button>
        )
      )}
    </div>
  );
}
