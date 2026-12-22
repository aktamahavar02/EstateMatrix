"use client";
import { useState } from "react";
import { Badge } from "@niveshghar/ui/components/badge";
import { Button } from "@niveshghar/ui/components/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@niveshghar/ui/components/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@niveshghar/ui/components/input-group";
import { ScrollArea } from "@niveshghar/ui/components/scroll-area";
import { Separator } from "@niveshghar/ui/components/separator";
import { Skeleton } from "@niveshghar/ui/components/skeleton";
import { cn } from "@niveshghar/ui/lib/utils";
import { GitCompareIcon, SearchIcon, SlidersHorizontalIcon, XIcon } from "lucide-react";

import { ScrollToTop } from "@/components/scroll-to-top";
import Link from "next/link";

import { LoadError } from "@/components/load-error";

import { type InventoryMap, MAX_COMPARED, PAGE_SIZE, type SortKey } from "./constants";
import { LoginPrompt } from "./detail-tabs";
import type { FilterState } from "./filters";
import { ActiveFilters } from "./active-filters";
import { ResultNavigation } from "./result-navigation";
import { ShareShortlist, ShortlistEditor, VisitSelect } from "./shortlist";
import { useCompareList } from "./compare-list";
import { useResultsView } from "./use-results-view";
import ProjectRow, { ProjectCard } from "./project-row";
import PropertyFilters from "./property-filters";
import SortSelect from "./sort-select";
import { useAreaUnit } from "./use-area-unit";
import type { Property } from "./types";


type Props = {
  notes: Map<number, { note: string | null; status: string | null }>;
  notesError: boolean;
  visit: string;
  onVisit: (value: string) => void;
  shareIds: number[];
  exclusions?: string[];
  propertyCounts?: Record<string, number>;
  mode: "map" | "saved";
  /** The whole map with no search, so results are whatever is in view. */
  browsing: boolean;
  needsLogin: boolean;
  loading: boolean;
  /** A new map view or filter is being loaded; the previous results stay on screen meanwhile. */
  fetching: boolean;
  error: string | null;
  /** Tries the failed load again. */
  onRetry: () => void;
  query: string;
  onQueryChange: (q: string) => void;
  sort: SortKey;
  onSortChange: (s: SortKey) => void;
  filters: FilterState;
  onFiltersChange: (next: FilterState) => void;
  onClearFilters: () => void;
  /** How many filters are on. */
  activeFilters: number;
  filtersOnly: boolean;
  typeCounts: Map<string, number>;
  inventory: InventoryMap;
  /** The projects loaded so far, in order. */
  results: Property[];
  /** How many match in all, so how many more "Show more" can bring. */
  matching: number;
  /** The submitted search, empty when browsing the map. */
  searchTerm: string;
  loadingMore: boolean;
  onShowMore: () => void;
  /** Nothing matched exactly; these are the closest spellings. */
  closeMatch: boolean;
  /** Matches the filters hide. */
  hiddenByFilters: number;
  selectedId: number | null;
  /** Opens the project in the map's preview. Without it, a click goes to the project's page. */
  onSelect?: (p: Property) => void;
  /** No map beside the list: it fills the page. */
  wide?: boolean;
  /** Shown beside the sort menu, such as the Saved page's map switch. */
  action?: React.ReactNode;
  total: number;
  flaggedCount: number;
  onQueryClear: () => void;
};

export default function PropertySidebar(props: Props) {
  const { loading, error, query, results, matching, total, flaggedCount } = props;
  const left = Math.max(0, matching - results.length);
  const savedMode = props.mode === "saved";
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const savedFilters = props.wide && !props.needsLogin;
  const { view, toggle } = useResultsView({ mapToolbar: !savedMode });
  const compared = useCompareList();
  const grid = view === "grid";
  const Project = grid ? ProjectCard : ProjectRow;
  const unit = useAreaUnit();
  const searching = props.searchTerm.length > 0;
  const status =
    (error
      ? "Could not load projects."
      : loading
        ? "Loading projects…"
        : savedMode
          ? props.needsLogin
            ? "Login required"
            : `${matching.toLocaleString("en-IN")} of ${total.toLocaleString("en-IN")} saved`
          : props.closeMatch
            ? `No exact match for “${props.searchTerm}”. Showing ${total.toLocaleString("en-IN")} close ${total === 1 ? "match" : "matches"}${props.fetching ? " · updating…" : ""}`
            : `${matching.toLocaleString("en-IN")} of ${total.toLocaleString("en-IN")} ${props.browsing ? "in this map view" : "matching"}${props.fetching ? " · updating…" : ""}`) +
    (flaggedCount > 0 ? ` · ${flaggedCount.toLocaleString("en-IN")} without map location` : "");

  return (
    <aside id={props.filtersOnly ? "map-filter-panel" : "project-sidebar"}
      aria-label={props.filtersOnly ? "Filters" : "Project results"}
      className={cn(
        "flex h-full w-full shrink-0 flex-col bg-background",
        props.wide ? "@container/saved" : props.filtersOnly ? "md:border-r" : "md:border-l",
      )}
    >
        <>
          <div className={cn("flex shrink-0 flex-col p-3", props.filtersOnly ? "h-full" : "max-h-[62%]", savedMode && "gap-3 overflow-y-auto", props.wide && "gap-4 p-4")}>
            {props.wide && (
              <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-semibold max-md:text-xl">Saved projects</h1>
                <p className="text-sm text-muted-foreground">
                  Your shortlist. Search it, sort it, compare up to {MAX_COMPARED} side by side or see them on the map.
                </p>
              </div>
            )}
            {/* On phones the map has its own search bar below it. Saved projects filter here, as you type. */}
            {props.filtersOnly ? (
              <h2 className="text-sm font-medium">Filters</h2>
            ) : (props.wide || !savedMode) && <div className={cn("flex items-center gap-2", !savedMode && "max-md:gap-3")}>
              {savedMode && <form
                className="min-w-0 flex-1"
                onSubmit={(e) => {
                  e.preventDefault();
                }}
              >
                <InputGroup className={cn(savedMode && "h-10")}>
                  <InputGroupAddon>
                    <SearchIcon />
                  </InputGroupAddon>
                  <InputGroupInput
                    value={query}
                    onChange={(e) => props.onQueryChange(e.target.value)}
                    placeholder="Search saved projects, RERA no.…"
                    autoComplete="off"
                    spellCheck={false}
                    aria-label="Search projects"
                    maxLength={100}
                  />
                  {query && (
                    <InputGroupAddon align="inline-end">
                      <InputGroupButton size="icon-xs" className="max-md:size-10" aria-label="Clear search" onClick={props.onQueryClear}>
                        <XIcon />
                      </InputGroupButton>
                    </InputGroupAddon>
                  )}
                </InputGroup>
              </form>}
              {!savedMode && toggle}
              {savedMode && props.action}
              {!savedMode && <div className="min-w-0 flex-1">
                <SortSelect value={props.sort} searching={searching} onChange={props.onSortChange} />
              </div>}
            </div>}

            {savedMode && !props.filtersOnly && <div className="flex flex-wrap items-center gap-2">
                <p role="status" className="min-w-0 flex-1 basis-24 text-sm text-muted-foreground">
                  {status}
                  {!loading && !error && props.hiddenByFilters > 0 && ` · ${props.hiddenByFilters.toLocaleString("en-IN")} hidden by filters`}
                </p>
              {savedFilters && (
                <Button variant="outline" className="@[52rem]/saved:hidden"
                  aria-controls="saved-filters" aria-expanded={filtersExpanded}
                  onClick={() => setFiltersExpanded((open) => !open)}>
                  <SlidersHorizontalIcon data-icon="inline-start" />
                  Filters
                  {props.activeFilters > 0 && <Badge>{props.activeFilters}</Badge>}
                </Button>
              )}
              {compared.length >= 2 && (
                <Button
                  variant="outline"
                  nativeButton={false}
                  className="shrink-0"
                  render={<Link href={`/compare?ids=${compared.join(",")}`} />}
                >
                  <GitCompareIcon data-icon="inline-start" />
                  Compare ({compared.length})
                </Button>
              )}
              {!props.needsLogin && toggle}
              <div className="w-40 shrink-0">
                <SortSelect saved value={props.sort} searching={searching} onChange={props.onSortChange} />
              </div>
            </div>}

            {savedMode && !props.filtersOnly && !props.needsLogin && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <VisitSelect filter value={props.visit} onChange={props.onVisit} />
                <ShareShortlist ids={props.shareIds} />
                <Link className="underline underline-offset-4" href="/shortlist">Recently viewed</Link>
                {props.notesError && <span role="alert">Notes unavailable. Reload to retry.</span>}
              </div>
            )}
            {props.filtersOnly && (
                <div className="min-h-0 overflow-y-auto">
                  <div className="flex flex-col gap-2 pt-3">
                    {props.activeFilters > 0 && (
                      <div className="sticky top-0 z-10">
                        <ActiveFilters filters={props.filters} change={props.onFiltersChange} clear={props.onClearFilters} />
                      </div>
                    )}
                    <PropertyFilters
                      showAreas
                      className="max-h-none"
                      filters={props.filters}
                      unit={unit}
                      typeCounts={props.typeCounts}
                      propertyCounts={props.propertyCounts}
                      active={props.activeFilters}
                      onChange={props.onFiltersChange}
                      onClear={props.onClearFilters}
                    />
                  </div>
                </div>
            )}
            {(!savedMode || props.filtersOnly) && (
              <p role="status" className="pt-2 text-xs text-muted-foreground">
                {status}
                {!loading && !error && props.hiddenByFilters > 0 && ` · ${props.hiddenByFilters.toLocaleString("en-IN")} hidden by filters`}
              </p>
            )}
          </div>
          {!props.filtersOnly && !props.needsLogin && props.activeFilters > 0 && (
            <div className={cn("shrink-0 px-3", !savedMode && "md:hidden")}>
              <ActiveFilters filters={props.filters} change={props.onFiltersChange} clear={props.onClearFilters} />
            </div>
          )}
          {!props.filtersOnly && <>
          <Separator />
          <div className="flex min-h-0 flex-1">
            {savedFilters && (
              <section id="saved-filters" aria-label="Saved project filters"
                className={cn(
                  "min-h-0 w-full shrink-0 flex-col gap-2 p-3 @[52rem]/saved:flex @[52rem]/saved:w-[19rem] @[52rem]/saved:py-4 @[52rem]/saved:pr-0 @[52rem]/saved:pl-4",
                  filtersExpanded ? "flex" : "hidden",
                )}>
                <PropertyFilters
                  showAreas
                  className="min-h-0 max-h-none flex-1"
                  filters={props.filters}
                  unit={unit}
                  typeCounts={props.typeCounts}
                  propertyCounts={props.propertyCounts}
                  active={props.activeFilters}
                  onChange={props.onFiltersChange}
                  onClear={props.onClearFilters}
                />
                <Button className="shrink-0 @[52rem]/saved:hidden" onClick={() => setFiltersExpanded(false)}>
                  {loading || props.fetching ? "Updating…" : `Show ${matching.toLocaleString("en-IN")} ${matching === 1 ? "project" : "projects"}`}
                </Button>
              </section>
            )}
          <ScrollArea className={cn("min-h-0 min-w-0 flex-1", savedFilters && filtersExpanded && "hidden @[52rem]/saved:block")}>
            <ResultNavigation scope={JSON.stringify([props.mode, props.searchTerm, props.filters, props.sort])}
              length={results.length} more={left > 0} load={props.onShowMore} busy={props.fetching || props.loadingMore || loading} />
            {props.needsLogin ? (
              <div className={cn("p-3", props.wide && "p-4")}>
                <LoginPrompt title="Log in to see your saved properties" description="Save properties from the map and find them here." />
              </div>
            ) : error && results.length === 0 ? (
              <LoadError className={cn("p-3", props.wide && "p-4")} message="Could not load projects." onRetry={props.onRetry} retrying={props.fetching} />
            ) : loading ? (
              <div className={cn("flex flex-col gap-2 p-3", props.wide && "p-4")}>
                {Array.from({ length: 8 }, (_, i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : results.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>
                    {savedMode && total === 0
                      ? "No saved properties yet"
                      : searching && [...props.searchTerm.replace(/[^\p{L}\p{N}]/gu, "")].length < 2
                        ? "Type a little more"
                        : searching && total === 0
                          ? `No projects match “${props.searchTerm}”`
                          : "No projects found"}
                  </EmptyTitle>
                  <EmptyDescription>
                    {props.exclusions?.length
                      ? `Results excluded by ${props.exclusions.join(", ")}.`
                      : savedMode
                      ? total === 0
                        ? "Search for a project and press Save."
                        : "Try a different search or clear active filters."
                      : searching && [...props.searchTerm.replace(/[^\p{L}\p{N}]/gu, "")].length < 2
                        ? "Use at least two letters: a locality, project, promoter or RERA number."
                        : searching && total === 0
                          ? "Try fewer words, a locality name, a promoter name or a RERA number."
                          : total > 0
                            ? "Every match is hidden by the active filters."
                            : "Nothing here yet. Move the map or search for a place."}
                  </EmptyDescription>
                </EmptyHeader>
                {(props.activeFilters > 0 || props.visit) && total > 0 && (
                  <Button variant="outline" onClick={() => { props.onVisit(""); props.onClearFilters(); }}>
                    Search without filters
                  </Button>
                )}
              </Empty>
            ) : (
              <ul
                className={cn(
                  "max-md:pb-20",
                  grid ? "grid gap-3 p-3" : "flex flex-col",
                  grid && (props.wide
                    ? "grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))]"
                    : "grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))]"),
                )}
              >
                {results.map((p) => (
                  <Project
                    key={p.id}
                    p={p}
                    inventory={props.inventory[p.id]}
                    current={p.id === props.selectedId}
                    onSelect={props.onSelect}
                    footer={savedMode && props.notes.has(p.id) ? (
                      <ShortlistEditor id={p.id} name={p.name} entry={props.notes.get(p.id)!} />
                    ) : undefined}
                  />
                ))}
                {left > 0 && (
                  <li className="col-span-full p-3">
                    <Button variant="outline" size="sm" className="w-full" disabled={props.loadingMore} onClick={props.onShowMore}>
                      {props.loadingMore ? "Loading…" : `Show ${Math.min(PAGE_SIZE, left)} more · ${left.toLocaleString("en-IN")} left`}
                    </Button>
                  </li>
                )}
              </ul>
            )}
            <ScrollToTop />
          </ScrollArea>
          </div>
          </>}
        </>
    </aside>
  );
}
