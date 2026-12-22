"use client";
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
import { ChevronDownIcon, GitCompareIcon, SearchIcon, SlidersHorizontalIcon, XIcon } from "lucide-react";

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
  onOpenFilters: () => void;
  panelOpen: boolean;
  onPanelOpenChange: (open: boolean) => void;
  typeCounts: Map<string, number>;
  collapsed: boolean;
  /** Phones only: the list fills the screen over the map, which stays mounted at full size beneath it. */
  mobileList: boolean;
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
  /** Empty for `saved`, where the box filters as you type. */
  onQuerySubmit: () => void;
  onQueryClear: () => void;
};

export default function PropertySidebar(props: Props) {
  const { loading, error, query, results, matching, total, flaggedCount } = props;
  const left = Math.max(0, matching - results.length);
  const savedMode = props.mode === "saved";
  const { view, toggle } = useResultsView({ mapToolbar: !savedMode });
  const compared = useCompareList();
  const grid = view === "grid";
  const Project = grid ? ProjectCard : ProjectRow;
  const filterButton = (
    <Button
      variant={props.activeFilters ? "secondary" : "outline"}
      className={cn("h-8 shrink-0 gap-1.5 px-2 max-md:hidden", props.activeFilters > 0 && "border border-primary/25")}
      aria-controls="map-filter-panel"
      aria-expanded={props.panelOpen}
      onClick={() => props.onPanelOpenChange(!props.panelOpen)}
    >
      <SlidersHorizontalIcon />
      Filters
      {props.activeFilters > 0 && (
        <span className="min-w-4 rounded-full bg-primary px-1 text-[10px] leading-4 text-primary-foreground tabular-nums">{props.activeFilters}</span>
      )}
      <ChevronDownIcon className={cn("size-3.5 motion-safe:transition-transform", props.panelOpen && "rotate-180")} />
    </Button>
  );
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
    <aside id="project-sidebar"
      className={cn(
        "h-full shrink-0 flex-col bg-background max-md:absolute max-md:inset-x-0 max-md:top-0 max-md:z-10 max-md:h-auto max-md:w-full max-md:max-w-none",
        savedMode ? "max-md:bottom-0" : "max-md:bottom-14",
        props.wide
          ? "flex w-full"
          : cn(
              "md:flex md:w-full border-r max-md:border-r-0",
              props.collapsed && "md:invisible",
              props.mobileList ? "max-md:flex" : "max-md:hidden",
            ),
      )}
    >
        <>
          <div className={cn("flex max-h-[62%] shrink-0 flex-col p-3", savedMode && "gap-3 overflow-y-auto", props.wide && "gap-4 p-4")}>
            {/* Shaped like the search page: title, then search and map, then count, compare and sort. Beside the map
                the column is narrow, so the title is kept for screen readers only. */}
            {savedMode && (
              <div className={props.wide ? "flex flex-col gap-1" : "sr-only"}>
                <h1 className="text-2xl font-semibold max-md:text-xl">Saved projects</h1>
                <p className="text-sm text-muted-foreground">
                  Your shortlist. Search it, sort it, compare up to {MAX_COMPARED} side by side or see them on the map.
                </p>
              </div>
            )}
            {/* On phones the map has its own search bar below it. Saved projects filter here, as you type. */}
            <div className={cn("flex items-center gap-2", !savedMode && "max-md:gap-3")}>
              <form
                className={cn("min-w-0 flex-1", !savedMode && "max-md:hidden")}
                onSubmit={(e) => {
                  e.preventDefault();
                  props.onQuerySubmit();
                }}
              >
                <InputGroup className={cn(savedMode && "h-10")}>
                  <InputGroupAddon>
                    <SearchIcon />
                  </InputGroupAddon>
                  <InputGroupInput
                    value={query}
                    onChange={(e) => props.onQueryChange(e.target.value)}
                    placeholder={savedMode ? "Search saved projects, RERA no.…" : "Search project, promoter, address, RERA no.…"}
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
              </form>
              {!savedMode && toggle}
              {savedMode ? props.action : filterButton}
              {!savedMode && <div className="min-w-0 flex-1 md:hidden">
                <SortSelect value={props.sort} searching={searching} onChange={props.onSortChange} />
              </div>}
            </div>

            {savedMode && <div className="flex flex-wrap items-center gap-2">
                <p role="status" className="min-w-0 flex-1 basis-24 text-sm text-muted-foreground">
                  {status}
                  {!loading && !error && props.hiddenByFilters > 0 && ` · ${props.hiddenByFilters.toLocaleString("en-IN")} hidden by filters`}
                </p>
              {!props.needsLogin && (
                <Button variant="outline" aria-haspopup="dialog" onClick={props.onOpenFilters}>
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

            {savedMode && !props.needsLogin && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <VisitSelect filter value={props.visit} onChange={props.onVisit} />
                <ShareShortlist ids={props.shareIds} />
                <Link className="underline underline-offset-4" href="/shortlist">Recently viewed</Link>
                {props.notesError && <span role="alert">Notes unavailable. Reload to retry.</span>}
              </div>
            )}
            {!savedMode && (
              <div
                id="map-filter-panel"
                inert={!props.panelOpen}
                className={cn(
                  "grid min-h-0 max-md:hidden motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-200",
                  props.panelOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                )}
              >
                <div className="min-h-0 overflow-y-auto">
                  <div className="flex flex-col gap-2 pt-3">
                    <SortSelect value={props.sort} searching={searching} onChange={props.onSortChange} />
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
              </div>
            )}
            {!savedMode && (
              <p role="status" className={cn("pt-2 text-xs text-muted-foreground", !props.panelOpen && "md:sr-only")}>
                {status}
                {!loading && !error && props.hiddenByFilters > 0 && ` · ${props.hiddenByFilters.toLocaleString("en-IN")} hidden by filters`}
              </p>
            )}
          </div>
          {!props.needsLogin && props.activeFilters > 0 && (
            <div className={cn("shrink-0 px-3", !savedMode && "md:hidden")}>
              <ActiveFilters filters={props.filters} change={props.onFiltersChange} clear={props.onClearFilters} />
            </div>
          )}
          <Separator />
          <ScrollArea className="min-h-0 flex-1">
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
        </>
    </aside>
  );
}
