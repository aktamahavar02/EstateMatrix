"use client";
import { Spinner } from "@niveshghar/ui/components/spinner";
import { Button } from "@niveshghar/ui/components/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@niveshghar/ui/components/empty";
import { Badge } from "@niveshghar/ui/components/badge";
import { Skeleton } from "@niveshghar/ui/components/skeleton";
import { cn } from "@niveshghar/ui/lib/utils";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { SlidersHorizontalIcon } from "lucide-react";
import { ProjectsToolbar, navigateProjects } from "./projects-toolbar";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { projectsUrl } from "@/lib/project-route";
import { replaceParams } from "@/lib/url-params";
import { LoadError } from "@/components/load-error";
import { ScrollToTop } from "@/components/scroll-to-top";

import { trpc } from "@/utils/trpc";

import { filterParams, readUrlFilters } from "./url-filters";
import { ActiveFilters } from "./active-filters";
import { ResultNavigation } from "./result-navigation";
import AreaChips from "./area-chips";
import { PAGE_SIZE, type SortKey } from "./constants";
import { activeFilterCount, clearFilters, type FilterState, toCriteria } from "./filters";
import { readPreferences, savePreferences, setPendingPlace } from "./map-state";
import MobileSearch from "./mobile-search";
import ProjectRow, { ProjectCard } from "./project-row";
import PropertyFilters from "./property-filters";
import SortSelect from "./sort-select";
import { useAreaUnit } from "./use-area-unit";

/** The counts do not depend on the zoom, but the search query needs one. */
const COUNTS_ZOOM = 7;

export default function HomeList({ q, view }: { q: string; view: "grid" | "list" }) {
  const router = useRouter();
  const params = useSearchParams();
  const unit = useAreaUnit();
  const [draft, setDraft] = useState(q);
  // A link naming filters or a sort wins over the ones remembered in this browser.
  const [remembered] = useState(() => {
    const prefs = readPreferences();
    return { ...prefs, ...readUrlFilters(prefs, params) };
  });
  const [sort, setSort] = useState<SortKey>(remembered.sort);
  const [filters, setFilters] = useState<FilterState>(remembered.filters);
  // Only narrow screens can hide the panel: wide ones have room for it beside the list.
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    savePreferences({ ...readPreferences(), sort, filters });
    if (window.location.pathname === "/projects") replaceParams({ ...filterParams(filters, sort), view });
    // `q`: a new search replaces the URL, which then needs these again.
  }, [sort, filters, q, view]);

  // A history entry can change filters without changing the mounted view.
  useEffect(() => {
    const restore = () => {
      if (window.location.pathname !== "/projects") return;
      const next = readUrlFilters(readPreferences(), new URLSearchParams(window.location.search));
      setSort(next.sort);
      setFilters(next.filters);
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  // The URL owns the search, so back, forward and shared links land on the same results.
  useEffect(() => setDraft(q), [q]);

  const scoped = { ...(q ? { query: q } : {}), criteria: toCriteria(filters) };
  const summary = useQuery({
    ...trpc.rera.search.queryOptions({ ...scoped, zoom: COUNTS_ZOOM }),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
  const list = useInfiniteQuery(
    trpc.rera.list.infiniteQueryOptions(
      { ...scoped, sort },
      { getNextPageParam: (last) => last.nextOffset, placeholderData: keepPreviousData, staleTime: 60_000 },
    ),
  );

  const pages = list.data?.pages ?? [];
  const items = pages.flatMap((page) => page.items);
  const inventory = Object.assign({}, ...pages.map((page) => page.inventory));
  const counts = summary.data?.counts;
  const matching = counts?.matching ?? 0;
  const left = Math.max(0, matching - items.length);
  const hidden = Math.max(0, (counts?.total ?? 0) - matching);
  const active = activeFilterCount(filters);
  const typeCounts = new Map(Object.entries(counts?.byType ?? {}));
  const error = summary.error ?? list.error;
  const loading = !error && (!summary.data || !list.data);
  // The old results stay on screen while a new filter or search loads, so their counts must not read as current.
  const updating = !error && !loading && (summary.isPlaceholderData || list.isPlaceholderData);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ProjectsToolbar view={view} draft={draft} change={setDraft}>
        <Link href="/shortlist" className="shrink-0 text-xs underline-offset-4 hover:underline max-sm:hidden">Recently viewed</Link>
      </ProjectsToolbar>
      <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex w-full flex-col gap-4 p-4">
        {/* Stays in reach while scrolling the list. */}
        <div className="sticky top-0 z-20 -mx-4 -my-2 flex gap-1.5 bg-background px-4 py-2 md:hidden">
          <MobileSearch
            className="min-w-0 flex-1"
            value={q}
            initial={q}
            onClear={() => {
              setDraft("");
              navigateProjects(view, "");
            }}
            onPlace={(place) => {
              setPendingPlace(place);
              const url = new URL(projectsUrl(window.location.href, "map", ""));
              router.push(`/search${url.search}` as import("next").Route);
            }}
            onProject={(project) => router.push(`/projects/${project.id}`)}
            onSubmit={(next) => navigateProjects(view, next)}
          />
        </div>

        {/* Pick any number of areas: projects in any of them show. */}
        <AreaChips
          className="flex flex-wrap items-center gap-1.5 max-md:hidden"
          areas={filters.areas}
          onChange={(areas) => setFilters({ ...filters, areas })}
        />

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[18rem_1fr]">
          <aside className={cn("min-w-0 lg:sticky lg:top-4 lg:block", !panelOpen && "hidden")}>
            <PropertyFilters
              filters={filters}
              unit={unit}
              typeCounts={typeCounts}
              propertyCounts={counts?.byProperty}
              active={active}
              onChange={setFilters}
              onClear={() => clearFilters(filters, setFilters)}
              className="max-md:max-h-none lg:max-h-[calc(100vh-2rem)]"
            />
            {/* On phones the panel pushes the Filters button down the page, so it closes from here. */}
            <Button className="mt-2 w-full md:hidden" onClick={() => setPanelOpen(false)}>
              {loading || updating ? "Loading projects…" : `Show ${matching.toLocaleString("en-IN")} ${matching === 1 ? "project" : "projects"}`}
            </Button>
          </aside>

          <section className="flex min-w-0 flex-col gap-3">
            <ResultNavigation scope={JSON.stringify(["search", q, filters, sort])} length={items.length}
              more={!!list.hasNextPage} busy={loading || list.isFetching || updating} load={() => void list.fetchNextPage()} />
            {active > 0 && <div className="sticky top-0 z-10 bg-background max-md:top-14">
              <ActiveFilters filters={filters} change={setFilters} clear={() => clearFilters(filters, setFilters)} />
            </div>}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                className="lg:hidden"
                aria-expanded={panelOpen}
                onClick={() => setPanelOpen(!panelOpen)}
              >
                <SlidersHorizontalIcon data-icon="inline-start" />
                Filters
                {active > 0 && <Badge>{active}</Badge>}
              </Button>
              <p role="status" className="flex min-w-40 flex-1 items-center gap-2 text-sm text-muted-foreground max-md:order-last max-md:basis-full">
                {(loading || updating) && <Spinner className="size-3.5 shrink-0" aria-hidden />}
                <span className="min-w-0">
                  {error
                    ? "Could not load projects."
                    : loading || updating
                      ? "Loading projects…"
                      : summary.data?.closeMatch
                        ? `No exact match for “${q}”. Showing ${matching.toLocaleString("en-IN")} close ${matching === 1 ? "match" : "matches"}`
                        : `${matching.toLocaleString("en-IN")} ${matching === 1 ? "project" : "projects"}${q ? ` matching “${q}”` : ""}`}
                  {!loading && !updating && hidden > 0 && ` · ${hidden.toLocaleString("en-IN")} hidden by filters`}
                </span>
              </p>
              <span className="hidden text-xs text-muted-foreground xl:inline" title="J next, K previous, Enter open">J / K to browse</span>
              <div className="w-56 max-w-full max-md:w-auto max-md:min-w-0 max-md:flex-1">
                <SortSelect value={sort} searching={!!q} onChange={setSort} />
              </div>
            </div>

            {loading ? (
              <div className="flex flex-col gap-2" aria-hidden>
                {Array.from({ length: 8 }, (_, i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : items.length === 0 && error ? (
              <LoadError
                message="Could not load projects."
                retrying={summary.isFetching || list.isFetching}
                onRetry={() => {
                  if (summary.isError) void summary.refetch();
                  if (list.isError) void list.refetch();
                }}
              />
            ) : items.length === 0 ? (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyTitle>{q ? `No projects match “${q}”` : "No projects found"}</EmptyTitle>
                  <EmptyDescription>
                    {hidden > 0
                      ? `${hidden} hidden by filters. Check ${counts?.exclusions?.join(", ") || "your active filters"}.`
                      : "Try fewer words, a locality name, a promoter name or a RERA number."}
                  </EmptyDescription>
                </EmptyHeader>
                {hidden > 0 && (
                  <Button variant="outline" size="sm" onClick={() => clearFilters(filters, setFilters)}>
                    Search without filters
                  </Button>
                )}
              </Empty>
            ) : (
              view === "grid" ? (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {items.map((p) => (
                    <ProjectCard key={p.id} p={p} inventory={inventory[p.id]} />
                  ))}
                </ul>
              ) : (
                <ul className="flex flex-col border border-b-0">
                  {items.map((p) => (
                    <ProjectRow key={p.id} p={p} inventory={inventory[p.id]} />
                  ))}
                </ul>
              )
            )}

            {left > 0 && !loading && (
              <Button
                variant="outline"
                size="sm"
                disabled={list.isFetchingNextPage}
                onClick={() => void list.fetchNextPage()}
              >
                {list.isFetchingNextPage
                  ? "Loading…"
                  : `Show ${Math.min(PAGE_SIZE, left)} more · ${left.toLocaleString("en-IN")} left`}
              </Button>
            )}
          </section>
        </div>
      </div>
      <ScrollToTop />
      </div>
    </div>
  );
}
