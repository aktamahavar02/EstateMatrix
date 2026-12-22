"use client";
import { ButtonGroup } from "@niveshghar/ui/components/button-group";
import { Spinner } from "@niveshghar/ui/components/spinner";
import { Badge } from "@niveshghar/ui/components/badge";
import { Button } from "@niveshghar/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@niveshghar/ui/components/dialog";
import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import {
  ListIcon,
  LocateFixedIcon,
  MapIcon,
  MaximizeIcon,
  MinimizeIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import { Drawer, DrawerContent, DrawerTitle } from "@niveshghar/ui/components/drawer";
import { ProjectsToolbar, navigateProjects } from "./projects-toolbar";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { replaceParams } from "@/lib/url-params";
import { trpc } from "@/utils/trpc";

import {
  hasLocation,
  PAGE_SIZE,
  type SortKey,
  sortProperties,
} from "./constants";
import {
  activeFilterCount,
  clearFilters,
  type FilterState,
  toCriteria,
} from "./filters";
import {
  patchSlot,
  readPendingPlace,
  readPreferences,
  readSlot,
  savePreferences,
  scopeFor,
  setPendingPlace,
} from "./map-state";
import { filterParams, readUrlFilters } from "./url-filters";
import MobileSearch from "./mobile-search";
import PlaceSearch, { type Place } from "./place-search";
import { boundsOf } from "@/components/map/geo";

import MapSplit from "./map-divider";
import PropertyMap, { type MapPick } from "./property-map";
import PropertyFilters from "./property-filters";
import PropertyPreview from "./property-preview";
import PropertySidebar from "./property-sidebar";
import { useAreaUnit } from "./use-area-unit";
import { useDebounced } from "./use-debounced";
import { useMyLocation } from "./use-my-location";

type View = {
  zoom: number;
  bbox: { south: number; north: number; west: number; east: number };
};

/** Until the map reports its first view. */
const START_ZOOM = 14;

const SAVED_MAP_KEY = "niveshghar:saved-map";
function readSavedMap() {
  try {
    return localStorage.getItem(SAVED_MAP_KEY) === "1";
  } catch {
    return false;
  }
}

export default function PropertyExplorer({
  mode,
  q,
}: {
  mode: "map" | "saved";
  q: string;
}) {
  const savedMode = mode === "saved";
  const routeParams = useSearchParams();
  const linked = Number(routeParams.get("project"));
  // The whole map with no search: the server sends only what is in view, so ask again when it moves.
  const browsing = !savedMode && !q;
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const signedIn = !!session;
  const [draft, setDraft] = useState(q);
  // This component only runs in the browser (see property-map-loader), so storage is safe to read here.
  // A link naming filters or a sort wins over the ones remembered in this browser.
  const [remembered] = useState(() => {
    const prefs = readPreferences();
    return { ...prefs, ...readUrlFilters(prefs, routeParams) };
  });
  const [fullscreen, setFullscreen] = useState(false);
  const [width, setWidth] = useState(() => {
    try { return Math.max(25, Math.min(65, Number(localStorage.getItem("niveshghar:map-width")) || 42)); }
    catch { return 42; }
  });
  useEffect(() => {
    const timeout = setTimeout(() => {
      try { localStorage.setItem("niveshghar:map-width", String(width)); } catch { /* Optional preference. */ }
    }, 180);
    return () => clearTimeout(timeout);
  }, [width]);
  const [collapsed, setCollapsed] = useState(true);
  const [mobileList, setMobileList] = useState(false);
  const [savedMobileFilters, setSavedMobileFilters] = useState(false);
  const [previewFocus, setPreviewFocus] = useState(false);
  // Saved projects open as a plain list; the map beside it is opt-in and remembered on this device.
  const [savedMap, setSavedMap] = useState(readSavedMap);
  const listOnly = savedMode && !savedMap;
  const toggleSavedMap = () => {
    const next = !savedMap;
    if (!next) closePreview();
    setSavedMap(next);
    setMobileList(false);
    setSavedMobileFilters(false);
    setFullscreen(false);
    try {
      localStorage.setItem(SAVED_MAP_KEY, next ? "1" : "0");
    } catch {
      // Private windows can refuse storage; the choice then lasts until the page is reloaded.
    }
  };
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setCompact(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const [sort, setSort] = useState<SortKey>(remembered.sort);
  const [showResults, setShowResults] = useState(savedMode && !remembered.collapsed);
  const workspace = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  const [lastPanel, setLastPanel] = useState<"filters" | "results">(showResults ? "results" : "filters");
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setNarrow(entry.contentRect.width < 920);
    });
    observer.observe(workspace.current!);
    return () => observer.disconnect();
  }, []);
  // Leave enough room for the map when only one side panel fits.
  const leftOpen = !compact && !collapsed && (!narrow || lastPanel === "filters");
  const panelOpen = compact ? savedMode && savedMobileFilters : leftOpen;
  const [filters, setFilters] = useState<FilterState>(remembered.filters);
  // Only the mobile Search map uses a filter sheet.
  const [filterSheet, setFilterSheet] = useState(false);
  const unit = useAreaUnit();
  const [view, setView] = useState<View | null>(null);
  const debouncedView = useDebounced(view, 300);
  const scope = scopeFor(mode, q);
  const [selectedId, setSelectedId] = useState(() => {
    if (Number.isInteger(linked) && linked > 0) return linked;
    return null;
  });
  useEffect(() => {
    if (!fullscreen) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && selectedId == null) setFullscreen(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [fullscreen, selectedId]);
  const [focus, setFocus] = useState<{ lat: number; lng: number } | null>(null);
  // The last project picked: it may be in neither the page of the list nor the map's groups.
  const [picked, setPicked] = useState<MapPick | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  // "Show more" is per search: a new search starts again at the first page.
  const [pages, setPages] = useState({ scope: "", count: 1 });

  useEffect(() => {
    savePreferences({ ...remembered, collapsed: savedMode ? !showResults : remembered.collapsed, sort, filters });
  }, [showResults, sort, filters, savedMode, remembered]);

  // Filters, sort and the open project in the URL, so a refresh, Back or a shared link shows the same.
  useEffect(() => {
    if (window.location.pathname !== (savedMode ? "/saved" : "/search")) return;
    replaceParams({
      ...filterParams(filters, sort),
      ...(!savedMode && { view: null }),
      project: selectedId != null ? String(selectedId) : null,
    });
    // `q`: a new search replaces the URL, which then needs these again.
  }, [filters, sort, selectedId, q, savedMode]);

  // Each search, the whole map and the Saved tab keep their own open project. Not on the first render, where a
  // project named in the URL may already be open.
  const slotScope = useRef(scope);
  useEffect(() => {
    if (slotScope.current === scope) return;
    slotScope.current = scope;
    setSelectedId(readSlot(scope).selectedId ?? null);
  }, [scope]);

  // A place belongs to the open map. Coming back to it from a search must not fly there again,
  // unless one was picked on the way here.
  useEffect(() => setPlace(readPendingPlace()), [scope]);

  // A history entry can change filters without changing the mounted view.
  useEffect(() => {
    if (savedMode) return;
    const restore = () => {
      if (window.location.pathname !== "/search") return;
      const params = new URLSearchParams(window.location.search);
      const next = readUrlFilters(readPreferences(), params);
      setSort(next.sort);
      setFilters(next.filters);
      const id = Number(params.get("project"));
      const nextScope = scopeFor("map", params.get("q")?.trim().slice(0, 100) ?? "");
      slotScope.current = nextScope;
      setSelectedId(Number.isInteger(id) && id > 0 ? id : null);
      setPicked(null);
      setFocus(null);
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [savedMode]);

  // The URL owns the search, so back, forward and shared links land on the same results.
  useEffect(() => setDraft(q), [q]);

  const scoped = {
    ...(browsing ? { bbox: debouncedView?.bbox } : { query: q }),
    criteria: toCriteria(filters),
  };
  const search = useQuery({
    // A search is not tied to the viewport, but its groups still depend on the zoom.
    ...trpc.rera.search.queryOptions({
      ...scoped,
      zoom: debouncedView?.zoom ?? START_ZOOM,
      compact,
    }),
    enabled: !savedMode && (!browsing || !!debouncedView),
    placeholderData: keepPreviousData, // keep the old markers on screen while the next results load
    staleTime: 60_000,
  });
  const resultsOpen = compact ? mobileList : showResults && (!narrow || lastPanel === "results");
  const list = useInfiniteQuery({
    ...trpc.rera.list.infiniteQueryOptions(
      { ...scoped, sort },
      {
        getNextPageParam: (last) => last.nextOffset,
        placeholderData: keepPreviousData,
        staleTime: 60_000,
      },
    ),
    enabled: !savedMode && resultsOpen && (!browsing || !!debouncedView),
  });
  const [visit, setVisit] = useState("");
  const entries = useQuery({
    ...trpc.rera.shortlist.queryOptions({ owner: session?.user.id ?? "" }),
    enabled: savedMode && signedIn,
  });
  const notes = new Map(entries.data?.map((entry) => [entry.id, entry]));
  const savedQuery = useQuery({
    ...trpc.rera.saved.queryOptions({ criteria: toCriteria(filters) }),
    placeholderData: keepPreviousData,
    enabled: savedMode && signedIn,
  });
  const data = search.data;
  const needsLogin = savedMode && !sessionPending && !signedIn;
  const savedData = signedIn ? savedQuery.data : undefined;
  // A shared Saved link can outlive a bookmark. Never open an unrelated preview.
  const validPreview = !savedMode || savedData?.candidates.some(({ project }) => project.id === selectedId);
  useEffect(() => {
    if (savedData && selectedId != null && !validPreview) {
      setSelectedId(null);
      patchSlot(scope, { selectedId: null });
      setMobileList(false);
    }
  }, [savedData, selectedId, validPreview, scope]);
  const updating = savedMode
    ? savedQuery.isFetching
    : search.isFetching ||
      (list.isFetching && !list.isFetchingNextPage) ||
      (browsing && view !== debouncedView);
  const listPages = list.data?.pages ?? [];
  const inventory = savedMode
    ? (savedData?.inventory ?? {})
    : Object.assign(
        {},
        data?.inventory,
        ...listPages.map((page) => page.inventory),
      );
  const failure = savedMode ? savedQuery.error : (search.error ?? (resultsOpen && list.error));
  const error = failure ? failure.message : null;
  const loading = savedMode
    ? !needsLogin && !savedData && !error
    : (!data || (resultsOpen && !list.data)) && !error;

  // Saved projects are all in the browser, so the search box filters them as you type.
  const needle = draft.trim().toLowerCase();
  const regNeedle = needle.replace(/[^a-z0-9]/g, "");
  const savedMarkers = savedData?.markers ?? [];
  const candidates = (savedData?.candidates ?? []).filter(({ project: p }) =>
    (!visit || (notes.get(p.id)?.status ?? "Uncategorized") === visit) &&
    (!needle || (regNeedle && p.regNo?.toLowerCase().replace(/[^a-z0-9]/g, "").includes(regNeedle)) ||
      [p.name, p.promoter, p.address].some((f) => f?.toLowerCase().includes(needle))));
  const eligible = new Set(candidates.filter((r) => !r.exclusions.length).map((r) => r.project.id));
  const savedResults = sortProperties(savedMarkers.filter((p) => eligible.has(p.id)), sort, inventory);
  const propertyCounts = savedMode ? candidates.reduce<Record<string, number>>((counts, row) => {
    if (row.exclusions.every((label) => label === "Property type")) {
      for (const type of row.project.propertyTypes ?? []) counts[type] = (counts[type] ?? 0) + 1;
    }
    return counts;
  }, {}) : data?.counts.byProperty;
  const listItems = listPages.flatMap((page) => page.items);
  // The server sorts and pages the map's list. Saved projects are few and all in the browser already.
  const savedShown = PAGE_SIZE * (pages.scope === scope ? pages.count : 1);
  const results = savedMode ? savedResults.slice(0, savedShown) : listItems;
  const matching = savedMode
    ? savedResults.length
    : (data?.counts.matching ?? 0);
  const markers = savedMode ? savedResults : (data?.markers ?? []);
  const typeCounts = new Map(Object.entries((savedMode ? savedData?.byType : data?.counts.byType) ?? {}));

  const select = (p: MapPick) => {
    setSelectedId(p.id);
    setPicked(p);
    // On a phone the list goes away with the row that had focus, so the preview takes it.
    setPreviewFocus(mobileList && window.matchMedia("(max-width: 767px)").matches);
    setMobileList(false);
    if (p.lat != null && p.lng != null) setFocus({ lat: p.lat, lng: p.lng });
    patchSlot(scope, { selectedId: p.id });
  };
  const selected =
    picked?.id === selectedId
      ? picked
      : ([...markers, ...listItems].find((p) => p.id === selectedId) ?? null);
  const located = savedMode ? savedResults.filter(hasLocation) : [];
  const fitArea = savedMode
    ? located.length
      ? boundsOf(located)
      : null
    : (data?.bounds ?? null);

  const closePreview = () => {
    setSelectedId(null);
    patchSlot(scope, { selectedId: null });
  };

  /** Only the open map follows a place, so a search has to give way to it first. */
  const goToPlace = (next: Place) => {
    closePreview();
    setMobileList(false);
    if (browsing) {
      setPlace(next);
      return;
    }
    setPendingPlace(next);
    navigateProjects("map", "");
  };
  const { locating, locate } = useMyLocation(goToPlace);

  const clear = () => {
    setDraft("");
    if (!savedMode && !browsing) navigateProjects("map", "");
  };

  const toggleLeft = () => {
    if (compact && savedMode) {
      setSavedMobileFilters(!savedMobileFilters);
      return;
    }
    setCollapsed(leftOpen);
    setLastPanel("filters");
    if (narrow) setShowResults(false);
  };

  const sidebar = (filtersOnly = false) => (
      <PropertySidebar
        mode={mode}
        notes={notes}
        notesError={entries.isError}
        visit={visit}
        onVisit={setVisit}
        shareIds={savedResults.map((p) => p.id)}
        propertyCounts={propertyCounts}
        exclusions={savedMode ? [...new Set(candidates.flatMap((r) => r.exclusions))] : data?.counts.exclusions}
        browsing={browsing}
        needsLogin={needsLogin}
        loading={loading}
        fetching={updating}
        error={error}
        onRetry={() => {
          if (savedMode) void savedQuery.refetch();
          else {
            if (search.isError) void search.refetch();
            if (list.isError) void list.refetch();
          }
        }}
        query={draft}
        onQueryChange={setDraft}
        onQueryClear={clear}
        sort={sort}
        filters={filters}
        onFiltersChange={setFilters}
        onClearFilters={() => clearFilters(filters, setFilters)}
        activeFilters={activeFilterCount(filters)}
        filtersOnly={filtersOnly}
        typeCounts={typeCounts}
        inventory={inventory}
        onSortChange={setSort}
        results={results}
        matching={matching}
        searchTerm={savedMode ? "" : q}
        loadingMore={list.isFetchingNextPage}
        onShowMore={() => {
          if (savedMode)
            setPages({
              scope,
              count: (pages.scope === scope ? pages.count : 1) + 1,
            });
          else void list.fetchNextPage();
        }}
        closeMatch={data?.closeMatch ?? false}
        hiddenByFilters={
          savedMode ? candidates.length - savedResults.length : Math.max(0, (data?.counts.total ?? 0) - matching)
        }
        selectedId={selectedId}
        onSelect={listOnly ? undefined : select}
        wide={listOnly}
        action={
          listOnly && signedIn ? (
            <Button
              variant="outline"
              className="h-10 shrink-0"
              aria-pressed={savedMap}
              onClick={toggleSavedMap}
            >
              <MapIcon data-icon="inline-start" />
              {savedMap ? "Hide map" : "Show map"}
            </Button>
          ) : undefined
        }
        total={savedMode ? (savedData?.total ?? 0) : (data?.counts.total ?? 0)}
        flaggedCount={
          savedMode
            ? savedResults.length - located.length
            : (data?.counts.unlocated ?? 0)
        }
      />
  );
  const map = (
      <div className="@container relative isolate h-full min-w-0 flex-1">
        <PropertyMap
          properties={markers}
          clusters={savedMode ? [] : (data?.clusters ?? [])}
          polygons={(savedMode ? savedData?.polygons : data?.polygons) ?? {}}
          fitKey={scope}
          fitTo={
            browsing || (!savedMode && search.isPlaceholderData)
              ? null
              : fitArea
          }
          savedView={() => readSlot(scope).view}
          onViewChange={setView}
          criteria={toCriteria(filters)}
          browsing={browsing}
          onMoved={(v) => patchSlot(scope, { view: v })}
          inventory={inventory}
          selected={selected}
          focus={focus}
          place={place}
          onSelect={select}
        />
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[1000] flex items-start gap-2">
          {browsing && (
            <PlaceSearch
              onPick={(next) => {
                closePreview();
                setPlace(next);
              }}
              onClear={() => setPlace(null)}
            />
          )}
          <Button
            variant="outline"
            className="pointer-events-auto ml-auto shrink-0 border-input bg-background text-foreground shadow-md hover:bg-muted dark:bg-background dark:hover:bg-muted @max-[32rem]:size-11"
            aria-label={fullscreen ? "Exit fullscreen map" : "Fullscreen map"}
            title={fullscreen ? "Exit fullscreen map (Esc)" : "Fullscreen map"}
            onClick={() => setFullscreen(!fullscreen)}
          >
            {fullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
            <span className="@max-[32rem]:hidden">{fullscreen ? "Exit fullscreen" : "Fullscreen"}</span>
          </Button>
        </div>
        {validPreview && selectedId != null && (
          <PropertyPreview
            key={selectedId}
            id={selectedId}
            onClose={closePreview}
            mobile={compact}
            takeFocus={previewFocus}
          />
        )}
        {!savedMode && !resultsOpen && !updating && selectedId == null && (search.isError || (data && !matching)) && (
          <div role="status" className="absolute top-1/2 left-1/2 z-[1000] flex w-64 max-w-[90%] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 border bg-background p-3 text-center text-sm shadow-md">
            {search.isError ? (
              <>
                Could not load projects.
                <Button size="sm" onClick={() => void search.refetch()}>Retry</Button>
              </>
            ) : (
              <>
                {browsing ? "No matches in this area. Move the map or zoom out." : "No projects match your search."}
                {!!data?.counts.total && activeFilterCount(filters) > 0
                  ? <Button variant="outline" size="sm" onClick={() => clearFilters(filters, setFilters)}>Clear filters</Button>
                  : !browsing && <Button variant="outline" size="sm" onClick={clear}>Clear search</Button>}
              </>
            )}
          </div>
        )}
        {updating && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute bottom-10 left-1/2 z-[1000] whitespace-nowrap max-md:top-16 max-md:bottom-auto max-md:left-3 max-md:translate-x-0 flex -translate-x-1/2 items-center gap-2 border bg-background px-3 py-1.5 text-xs shadow-md"
          >
            <Spinner className="size-3.5" />
            {loading ? "Loading projects…" : "Updating projects…"}
          </div>
        )}
        {/* Tab attached to the sidebar's right edge; same surface colors as the sidebar. */}
        {!compact && <Button
          variant="outline"
          size="icon"
          className="absolute inset-y-0 left-0 z-[1000] my-auto h-14 w-6 active:not-aria-[haspopup]:translate-y-0 rounded-r-lg rounded-l-none max-md:hidden border-l-0 border-border bg-background shadow-md hover:bg-muted dark:border-border dark:bg-background dark:hover:bg-muted"
          aria-label={leftOpen ? "Hide filters" : "Show filters"}
          aria-controls={leftOpen ? "map-filter-panel" : undefined}
          title={leftOpen ? "Hide filters" : "Show filters"}
          aria-expanded={leftOpen}
          onClick={toggleLeft}
        >
          {leftOpen ? <ChevronLeftIcon /> : <ChevronRightIcon />}
        </Button>}
      </div>
  );
  return (
    <div ref={workspace} className={fullscreen
      ? "fixed inset-0 z-40 flex min-h-0 flex-col bg-background"
      : "flex h-full min-h-0 flex-col"}>
      {!listOnly && (
        <ProjectsToolbar view="map" saved={savedMode} draft={draft} change={setDraft}>
          {savedMode && <Button variant="outline" className="h-9 max-md:h-10" onClick={toggleSavedMap} aria-label="Hide map">
            <MapIcon /><span className="max-lg:hidden">Hide map</span>
          </Button>}
          {(!savedMode || compact) && (
            <Button variant={panelOpen ? "secondary" : "outline"} className={savedMode ? "h-9 max-md:h-10" : "h-9 max-md:hidden"}
              aria-expanded={panelOpen}
              aria-controls={panelOpen ? "map-filter-panel" : undefined}
              onClick={toggleLeft}>
              <SlidersHorizontalIcon /> Filters
              {activeFilterCount(filters) > 0 && <Badge>{activeFilterCount(filters)}</Badge>}
            </Button>
          )}
          <Button variant={resultsOpen ? "secondary" : "outline"}
            className="h-9 gap-1.5 max-md:h-10 max-sm:px-2 lg:min-w-40"
            aria-expanded={resultsOpen} aria-controls={compact || !resultsOpen ? undefined : "project-sidebar"}
            aria-haspopup={compact ? "dialog" : undefined}
            onClick={() => {
              if (compact) {
                closePreview();
                setSavedMobileFilters(false);
                setMobileList(true);
              } else {
                setShowResults(!resultsOpen);
                setLastPanel("results");
                if (narrow) setCollapsed(true);
              }
            }}>
            <ListIcon className="max-sm:hidden" />
            <span className="max-lg:hidden">{resultsOpen ? "Hide results" : "Show results"}</span>
            <span className="lg:hidden">Results</span>
            {(savedMode ? savedData : data) && !updating && <span className="tabular-nums text-muted-foreground max-[360px]:hidden">({matching.toLocaleString("en-IN")})</span>}
          </Button>
        </ProjectsToolbar>
      )}
    <div className="relative flex min-h-0 w-full flex-1 overflow-clip max-md:isolate max-md:flex-col">
      {listOnly || compact ? (
        <>
          {listOnly ? sidebar() : (
            <Drawer open={mobileList} onOpenChange={setMobileList} showSwipeHandle>
              <DrawerContent className="h-[82dvh] pb-[env(safe-area-inset-bottom)]">
                <div className="flex items-center justify-between px-3">
                  <DrawerTitle>Map results</DrawerTitle>
                  <Button variant="ghost" onClick={() => setMobileList(false)}>
                    <MapIcon /> Back to map
                  </Button>
                </div>
                <div className="min-h-0 flex-1">{sidebar()}</div>
              </DrawerContent>
            </Drawer>
          )}
          {!listOnly && savedMode && panelOpen && (
            <div className="min-h-0 max-h-[55%] shrink-0 overflow-y-auto border-b">
              {sidebar(true)}
            </div>
          )}
          {!listOnly && map}
          {listOnly && validPreview && selectedId != null && (
            <PropertyPreview key={selectedId} id={selectedId} onClose={closePreview} takeFocus mobile={compact} />
          )}
        </>
      ) : (
        <MapSplit
          left={leftOpen ? sidebar(true) : null}
          right={resultsOpen ? sidebar() : null}
          width={width} onWidth={setWidth}
        >
          {map}
        </MapSplit>
      )}
      {/* Below the map rather than over it, so the map's logo and terms stay visible as Google requires. */}
      {!savedMode && (
        <div className="flex h-14 shrink-0 items-center gap-1.5 border-t bg-background px-2 md:hidden">
          <MobileSearch
            className="min-w-0 flex-1"
            value={place?.name ?? q}
            initial={q}
            onClear={() => {
              if (place) setPlace(null);
              else clear();
            }}
            onPlace={goToPlace}
            onProject={select}
            onSubmit={(next) =>
              navigateProjects("map", next)
            }
          />
          <ButtonGroup aria-label="Map actions">
            <Button
              variant="outline"
              size="icon"
              aria-label="Show projects near my location"
              disabled={locating}
              onClick={locate}
            >
              {locating ? (
                <Spinner />
              ) : (
                <LocateFixedIcon />
              )}
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="relative"
              aria-label="Filters"
              aria-haspopup="dialog"
              aria-expanded={filterSheet}
              onClick={() => setFilterSheet(true)}
            >
              <SlidersHorizontalIcon />
              {activeFilterCount(filters) > 0 && (
                <Badge className="absolute -top-1.5 -right-1.5 h-4 min-w-4 px-1">
                  {activeFilterCount(filters)}
                </Badge>
              )}
            </Button>
          </ButtonGroup>
        </div>
      )}
      {/*
        Phones: the filters slide up from the bottom bar that opened them, in reach of the thumb, with the whole
        screen to scroll in. They apply as they change; the button at the foot only closes the sheet.
      */}
      <Dialog open={filterSheet && compact && !savedMode} onOpenChange={setFilterSheet}>
          <DialogContent className="top-auto bottom-0 left-0 max-h-[85dvh] w-full max-w-none translate-x-0 translate-y-0 gap-0 border-x-0 border-b-0 p-0 pb-[env(safe-area-inset-bottom)] transition-transform duration-200 ease-out data-starting-style:translate-y-full data-starting-style:scale-100 data-starting-style:opacity-100 data-ending-style:translate-y-full data-ending-style:scale-100 data-ending-style:opacity-100 sm:max-w-none md:bottom-auto md:top-1/2 md:left-1/2 md:max-w-md md:-translate-x-1/2 md:-translate-y-1/2 md:border">
            <div className="flex flex-col gap-0.5 border-b px-4 pt-4 pb-3 pr-14">
              <DialogTitle className="text-base">Filters</DialogTitle>
              <DialogDescription>
                {activeFilterCount(filters) > 0
                  ? `${activeFilterCount(filters)} on · results update as you change them`
                  : "Results update as you change them"}
              </DialogDescription>
            </div>
            <PropertyFilters
              showAreas
              className="max-h-none min-h-0 flex-1 overscroll-contain border-0 p-4"
              filters={filters}
              unit={unit}
              typeCounts={typeCounts}
              propertyCounts={propertyCounts}
              active={activeFilterCount(filters)}
              onChange={setFilters}
              onClear={() => clearFilters(filters, setFilters)}
            />
            <div className="border-t p-3">
              <Button size="lg" className="h-12 w-full text-sm" onClick={() => setFilterSheet(false)}>
                {updating
                  ? "Updating…"
                  : `Show ${matching.toLocaleString("en-IN")} ${matching === 1 ? "project" : "projects"}`}
              </Button>
            </div>
          </DialogContent>
      </Dialog>
    </div>
    </div>
  );
}
