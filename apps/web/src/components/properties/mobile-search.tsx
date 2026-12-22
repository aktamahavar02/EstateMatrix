"use client";
import { Spinner } from "@niveshghar/ui/components/spinner";
import { Button } from "@niveshghar/ui/components/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@niveshghar/ui/components/sheet";
import { Command, CommandInput, CommandList, CommandGroup, CommandItem } from "@niveshghar/ui/components/command";
import { Skeleton } from "@niveshghar/ui/components/skeleton";
import { cn } from "@niveshghar/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftIcon, ClockIcon, LocateFixedIcon, MapPinIcon, SearchIcon, XIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import { z } from "zod";

import { LoadError } from "@/components/load-error";
import { trpc } from "@/utils/trpc";

import { AREA_SHORTCUTS, colorFor, inrCompact } from "./constants";
import { EMPTY_FILTERS, toCriteria } from "./filters";
import type { Place } from "./place-search";
import TypeDot from "./type-dot";
import type { Property } from "./types";
import { useDebounced } from "./use-debounced";
import { useMyLocation } from "./use-my-location";

const MIN_LENGTH = 2;
const MAX_LENGTH = 100;
const MAX_PLACE_LENGTH = 80;
const DEBOUNCE_MS = 250;
const MAX_PROJECTS = 6;
const MAX_RECENT = 5;
const STALE_MS = 60_000;
const RECENT_KEY = "niveshghar:recent-searches";

const recentEntry = z.union([
  z.object({ type: z.literal("query"), text: z.string() }),
  z.object({
    type: z.literal("place"),
    place: z.object({
      id: z.string(),
      name: z.string(),
      kind: z.string(),
      context: z.string().nullable(),
      lat: z.number(),
      lng: z.number(),
      bounds: z.object({ south: z.number(), north: z.number(), west: z.number(), east: z.number() }),
    }),
  }),
]);
type RecentEntry = z.infer<typeof recentEntry>;

const labelOf = (entry: RecentEntry) => (entry.type === "query" ? entry.text : entry.place.name);

function readRecent(): RecentEntry[] {
  try {
    const parsed = z.array(recentEntry).safeParse(JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

function remember(entry: RecentEntry) {
  const others = readRecent().filter((e) => labelOf(e).toLowerCase() !== labelOf(entry).toLowerCase());
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([entry, ...others].slice(0, MAX_RECENT)));
  } catch {
    // Storage blocked or full: search still works, it just will not be remembered.
  }
}

function Row({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  const id = useId();
  return (
    <CommandItem value={id} onSelect={onClick} className="min-h-12 gap-3 px-4 py-3 text-left">
      {children}
    </CommandItem>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <CommandGroup heading={title}>{children}</CommandGroup>;
}

type Actions = {
  onPlace: (place: Place) => void;
  onProject: (project: Property) => void;
  onSubmit: (text: string) => void;
};

function SearchSheet({ initial, onClose, onPlace, onProject, onSubmit }: Actions & { initial: string; onClose: () => void }) {
  const [text, setText] = useState(initial);
  const [recent] = useState(readRecent);
  const query = text.trim();
  const term = useDebounced(query, DEBOUNCE_MS);
  const typing = query.length >= MIN_LENGTH;
  const enabled = term.length >= MIN_LENGTH;

  const places = useQuery({
    ...trpc.rera.places.queryOptions({ query: term.slice(0, MAX_PLACE_LENGTH) }),
    enabled,
    retry: false,
    staleTime: STALE_MS,
  });
  const projects = useQuery({
    ...trpc.rera.list.queryOptions({ query: term, criteria: toCriteria(EMPTY_FILTERS), sort: "relevance" }),
    enabled,
    staleTime: STALE_MS,
  });

  const placeList = term === query ? places.data?.places ?? [] : [];
  const projectList = term === query ? (projects.data?.items ?? []).slice(0, MAX_PROJECTS) : [];
  // Both lists count: "no match" must wait for places too, and results kept from the last term are not an answer.
  const loading =
    typing &&
    (term !== query ||
      projects.isPending ||
      (places.isPending && places.fetchStatus !== "idle"));

  const pickPlace = (place: Place) => {
    remember({ type: "place", place });
    onClose();
    onPlace(place);
  };
  const submit = (value: string) => {
    if (value.length < MIN_LENGTH) return;
    remember({ type: "query", text: value });
    onClose();
    onSubmit(value);
  };
  const { locating, locate } = useMyLocation((place) => {
    onClose();
    onPlace(place);
  });

  const input = useRef<HTMLInputElement>(null);
  return (
    <SheetContent side="top" className="data-[side=top]:h-dvh gap-0" showCloseButton={false} initialFocus={input}>
      <SheetTitle className="sr-only">Search areas and projects</SheetTitle>
      <Command label="Search areas and projects" shouldFilter={false} loop className="min-h-0">
        <div className="flex shrink-0 items-center gap-1 border-b p-2 pt-[calc(0.5rem+env(safe-area-inset-top))]">
          <Button type="button" variant="ghost" size="icon" aria-label="Close search" onClick={onClose}>
            <ArrowLeftIcon />
          </Button>
          <div className="min-w-0 flex-1">
            <CommandInput ref={input} value={text} onValueChange={setText} maxLength={MAX_LENGTH}
              placeholder="Area, project, promoter or RERA no.…" spellCheck={false}
              aria-label="Search areas and projects" enterKeyHint="search" className="text-base" />
          </div>
          {text && (
            <Button variant="ghost" size="icon" aria-label="Clear search"
              onClick={() => { setText(""); input.current?.focus(); }}>
              <XIcon />
            </Button>
          )}
        </div>
        <CommandList className="min-h-0 max-h-none flex-1 overscroll-contain pb-[env(safe-area-inset-bottom)]">
          {!typing ? (
            <>
              <div className="pt-1">
                <Row onClick={locate}>
                  {locating ? (
                    <Spinner className="size-4 shrink-0" aria-hidden />
                  ) : (
                    <LocateFixedIcon className="size-4 shrink-0 text-primary" aria-hidden />
                  )}
                  <span className="text-sm font-medium">Near me</span>
                </Row>
              </div>
              {recent.length > 0 && (
                <Section title="Recent">
                  {recent.map((entry) => (
                    <Row
                      key={labelOf(entry)}
                      onClick={() => (entry.type === "place" ? pickPlace(entry.place) : submit(entry.text))}
                    >
                      <ClockIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="truncate text-sm">{labelOf(entry)}</span>
                    </Row>
                  ))}
                </Section>
              )}
              <section>
                <h2 className="px-4 pt-4 pb-2 text-xs font-medium text-muted-foreground">Popular areas</h2>
                <div className="flex flex-wrap gap-1.5 px-4">
                  {AREA_SHORTCUTS.map((area) => (
                    <Button key={area} variant="outline" size="sm" onClick={() => { setText(area); input.current?.focus(); }}>
                      {area}
                    </Button>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <>
              <div className="pt-1">
                <Row onClick={() => submit(query)}>
                  <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="truncate text-sm">
                    Search for <span className="font-medium">&ldquo;{query}&rdquo;</span>
                  </span>
                </Row>
              </div>
              {placeList.length > 0 && (
                <Section title="Places">
                  {placeList.map((place) => (
                    <Row key={place.id} onClick={() => pickPlace(place)}>
                      <MapPinIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-sm">{place.name}</span>
                        <span className="truncate text-xs text-muted-foreground capitalize">
                          {[place.kind, place.context].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </Row>
                  ))}
                </Section>
              )}
              {projectList.length > 0 && (
                <Section title="Projects">
                  {projectList.map((project) => (
                    <Row
                      key={project.id}
                      onClick={() => {
                        remember({ type: "query", text: project.name });
                        onClose();
                        onProject(project);
                      }}
                    >
                      <TypeDot color={colorFor(project.projectType)} />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-sm">{project.name}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {[project.costRange[0] != null ? inrCompact(project.costRange[0]) : null, project.address]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                    </Row>
                  ))}
                </Section>
              )}
              {loading && projectList.length === 0 && (
                <div className="flex flex-col gap-2 p-4" aria-hidden>
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              )}
              {projects.isError || (places.isError && projectList.length === 0) ? (
                // A failed lookup is not "no match": say so, and let the visitor try again.
                <LoadError
                  className="p-4"
                  message={projects.isError ? "Could not search projects." : "Could not search areas."}
                  retrying={projects.isFetching || places.isFetching}
                  onRetry={() => {
                    if (projects.isError) void projects.refetch();
                    if (places.isError) void places.refetch();
                  }}
                />
              ) : (
                !loading &&
                placeList.length === 0 &&
                projectList.length === 0 && (
                  <p role="status" className="p-4 text-sm text-muted-foreground">
                    No areas or projects match. Try fewer words or a locality name.
                  </p>
                )
              )}
            </>
          )}
        </CommandList>
      </Command>
    </SheetContent>
  );
}

/** The phone's search: a bar within thumb reach that opens a full-screen page, so the keyboard hides no results. */
export default function MobileSearch({
  value,
  initial,
  onClear,
  className,
  ...actions
}: Actions & {
  /** What the bar shows now: the place or search in use. */
  value: string;
  /** What the search page starts with. */
  initial: string;
  onClear?: () => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <div className={cn("relative", className)}>
        <SheetTrigger
          className={cn(
            "flex h-10 w-full items-center gap-2 border border-input bg-background pl-2.5 text-left text-sm outline-none focus-visible:border-ring dark:bg-input/30",
            value && onClear ? "pr-10" : "pr-2.5",
          )}
        >
          <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className={cn("truncate", !value && "text-muted-foreground")}>{value || "Search area or project"}</span>
        </SheetTrigger>
        {value && onClear && (
          <Button
            variant="ghost"
            size="icon-xs"
            className="absolute top-0 right-0 size-10 max-md:size-10"
            aria-label="Clear search"
            onClick={onClear}
          >
            <XIcon />
          </Button>
        )}
      </div>
      {open && <SearchSheet initial={initial} onClose={() => setOpen(false)} {...actions} />}
    </Sheet>
  );
}
