"use client";
import { Button } from "@niveshghar/ui/components/button";
import { cn } from "@niveshghar/ui/lib/utils";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { InputGroup, InputGroupInput } from "@niveshghar/ui/components/input-group";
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
const LIST_ID = "area-suggestions";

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
  const [active, setActive] = useState(0);
  const has = (a: string) => areas.some((x) => x.toLowerCase() === a.toLowerCase());
  const query = text.trim();
  const term = useDebounced(query, DEBOUNCE_MS);
  const suggestions = useQuery({
    ...trpc.rera.areas.queryOptions({ query: term }),
    enabled: adding && term.length >= MIN_LENGTH,
    staleTime: STALE_MS,
    retry: false,
    placeholderData: keepPreviousData,
  });
  // Areas already picked are not offered again; the same name can come from two districts, so keep the first.
  const offered = (query.length >= MIN_LENGTH ? (suggestions.data?.places ?? []) : [])
    .map((p) => p.name)
    .filter((n, i, all) => !has(n) && all.indexOf(n) === i);
  const activeIndex = Math.min(active, offered.length - 1);
  const shown = [...AREA_SHORTCUTS, ...areas.filter((a) => !AREA_SHORTCUTS.some((s) => s.toLowerCase() === a.toLowerCase()))];

  // Enter takes the highlighted suggestion; with none, what was typed.
  const add = (picked?: string) => {
    const area = (picked ?? text).trim().replace(/\s+/g, " ");
    if (area && !has(area) && areas.length < MAX_AREAS) onChange([...areas, area]);
    setText("");
    setActive(0);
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
        <div className="relative">
          <InputGroup className="h-6 w-44">
            <InputGroupInput
              autoFocus
              className="text-xs"
              maxLength={MAX_AREA_LENGTH}
              placeholder="Area, e.g. Shela"
              aria-label="Add an area"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={offered.length > 0}
              aria-controls={LIST_ID}
              aria-activedescendant={offered.length ? `${LIST_ID}-${activeIndex}` : undefined}
              autoComplete="off"
              spellCheck={false}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setActive(0);
              }}
              onBlur={() => add()}
              onKeyDown={(e) => {
                if (e.key === "Enter") add(offered[activeIndex]);
                if (e.key === "Escape") {
                  setText("");
                  setAdding(false);
                }
                if (offered.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
                  e.preventDefault();
                  setActive((activeIndex + (e.key === "ArrowDown" ? 1 : -1) + offered.length) % offered.length);
                }
              }}
            />
          </InputGroup>
          {offered.length > 0 && (
            // Clicking the list must not blur the box, or it would close before the click lands.
            <ul
              id={LIST_ID}
              role="listbox"
              aria-label="Areas"
              className="absolute top-full left-0 z-50 mt-1 flex w-56 flex-col border bg-popover text-xs shadow-md"
              onMouseDown={(e) => e.preventDefault()}
            >
              {offered.map((name, i) => {
                const place = suggestions.data?.places.find((p) => p.name === name);
                return (
                  <li
                    key={name}
                    id={`${LIST_ID}-${i}`}
                    role="option"
                    aria-selected={i === activeIndex}
                    onClick={() => add(name)}
                    onMouseEnter={() => setActive(i)}
                    className={cn("flex cursor-pointer flex-col gap-0.5 px-2 py-1.5", i === activeIndex && "bg-muted")}
                  >
                    <span className="font-medium">{name}</span>
                    {place && (
                      <span className="text-[11px] text-muted-foreground capitalize">
                        {[place.kind, place.context].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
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
