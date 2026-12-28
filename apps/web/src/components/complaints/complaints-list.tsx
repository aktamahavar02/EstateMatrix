"use client";
import type { ComplaintKind, ProjectComplaints } from "@niveshghar/api/developer/types";
import { Button } from "@niveshghar/ui/components/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@niveshghar/ui/components/empty";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@niveshghar/ui/components/input-group";
import { Skeleton } from "@niveshghar/ui/components/skeleton";
import { Spinner } from "@niveshghar/ui/components/spinner";
import { ToggleGroup, ToggleGroupItem } from "@niveshghar/ui/components/toggle-group";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { SearchIcon, XIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useEffect, useState } from "react";

import { TrackFlags } from "@/components/developers/track-flags";
import { LoadError } from "@/components/load-error";
import { fmtDate } from "@/components/properties/detail";
import { LoginPrompt } from "@/components/properties/detail-tabs";
import { useDebounced } from "@/components/properties/use-debounced";
import { ScrollToTop } from "@/components/scroll-to-top";
import { authClient } from "@/lib/auth-client";
import { replaceParams } from "@/lib/url-params";
import { trpc } from "@/utils/trpc";

import type { ComplaintsListState } from "./list-state";

/** `having` finishes "No saved record lists …"; `order` says what comes first. */
const KINDS: { value: ComplaintKind; label: string; having: string; order: string }[] = [
  { value: "all", label: "All", having: "open complaints, authority actions or penalty notices", order: "most open cases first" },
  { value: "complaints", label: "Open complaints", having: "open complaints", order: "most open complaints first" },
  { value: "actions", label: "Authority actions", having: "open authority actions", order: "most open actions first" },
  { value: "penalties", label: "Penalty notices", having: "penalty notices", order: "most notices first" },
];

const num = (n: number) => n.toLocaleString("en-IN");

function Row({ p }: { p: ProjectComplaints }) {
  return (
    // "Show more" can grow the list: rows off screen skip layout and paint (see project-row.tsx).
    <li className="relative flex flex-col gap-1 border-b p-3 [content-visibility:auto] [contain-intrinsic-size:auto_120px] hover:bg-muted/50 has-[a:focus-visible]:bg-muted md:px-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        {/* The whole row opens the developer's track record on the project's page. */}
        <Link
          href={`/projects/${p.id}?tab=track` as Route}
          className="min-w-0 font-medium break-words after:absolute after:inset-0 hover:underline"
        >
          {p.name}
        </Link>
        <span className="text-xs text-muted-foreground">Record fetched {fmtDate(p.fetchedAt)}</span>
      </div>
      <span className="text-sm break-words">{p.promoterName ?? "Developer not known"}</span>
      <span className="text-xs break-words text-muted-foreground">{p.address ?? p.district ?? "Area not known"}</span>
      <span className="text-xs break-all text-muted-foreground">{p.regNo}</span>
      <TrackFlags flags={p.flags} />
    </li>
  );
}

function RowsSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden>
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-28 w-full" />
      ))}
    </div>
  );
}

/** The searchable list itself. Only for signed-in visitors: the query needs a login. */
function Results({ initial }: { initial: ComplaintsListState }) {
  const [text, setText] = useState(initial.q);
  const query = useDebounced(text.trim(), 300);
  const [kind, setKind] = useState<ComplaintKind>(initial.kind);
  // In the URL, so Back from a project comes back to the same search and filter.
  useEffect(() => {
    replaceParams({ q: query || null, kind: kind === "all" ? null : kind });
  }, [query, kind]);

  const list = useInfiniteQuery(
    trpc.developer.complaints.infiniteQueryOptions(
      { ...(query ? { query } : {}), kind },
      {
        getNextPageParam: (last) => last.nextOffset,
        placeholderData: keepPreviousData,
        staleTime: 5 * 60_000,
        retry: (count, error) => !["UNAUTHORIZED", "BAD_REQUEST"].includes(error.data?.code ?? "") && count < 2,
      },
    ),
  );
  const first = list.data?.pages[0];
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];
  const total = first?.total ?? 0;
  const updating = list.isPlaceholderData || (list.isFetching && !list.isFetchingNextPage);
  const tooShort = query !== "" && [...query.replace(/[^\p{L}\p{N}]/gu, "")].length < 2;
  const { having, order } = KINDS.find((k) => k.value === kind)!;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <InputGroup className="h-10 min-w-56 flex-1">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={text}
            maxLength={100}
            onChange={(e) => setText(e.target.value)}
            placeholder="Project, developer or RERA no."
            autoComplete="off"
            spellCheck={false}
            aria-label="Search projects with RERA complaints"
          />
          {text && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" className="max-md:size-10" aria-label="Clear search" onClick={() => setText("")}>
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <ToggleGroup<ComplaintKind>
          aria-label="Show projects with"
          variant="outline"
          value={[kind]}
          onValueChange={([v]) => {
            if (v) setKind(v);
          }}
          className="max-w-full flex-wrap"
        >
          {KINDS.map((k) => (
            <ToggleGroupItem
              key={k.value}
              value={k.value}
              className="h-10 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {k.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {first && (
        <p className="max-w-prose text-sm text-muted-foreground">
          Track records are saved for {num(first.coverage.saved)} of {num(first.coverage.projects)} projects. A project
          missing from this list is not proof of a clean record: its record may not be saved, its complaint figures may
          not be known, or GujRERA may not list all its cases.
        </p>
      )}

      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        {updating && <Spinner className="size-3.5" aria-hidden />}
        {list.isPending || list.isPlaceholderData
          ? "Loading projects…"
          : !first
            ? null
            : first.closeMatch && total > 0
              ? `No exact match for “${query}”. Showing ${num(total)} close ${total === 1 ? "match" : "matches"}`
              : `${num(total)} ${total === 1 ? "project" : "projects"}${query ? ` matching “${query}”` : ""}${total > 1 ? `, ${order}` : ""}`}
      </p>

      {/* An empty previous answer says nothing about the new search: never show it as "none" while that loads. */}
      {list.isPending || (list.isPlaceholderData && items.length === 0) ? (
        <RowsSkeleton />
      ) : !first ? (
        <LoadError message="Could not load RERA complaints." onRetry={() => void list.refetch()} retrying={list.isFetching} />
      ) : items.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>
              {tooShort ? "Type a little more" : query ? `No listed projects match “${query}”` : `No saved record lists ${having}`}
            </EmptyTitle>
            <EmptyDescription>
              {tooShort
                ? "Use at least two letters: a project, developer, area or RERA number."
                : query
                  ? `No saved record matching this search lists ${having}. That is not proof of a clean record.`
                  : "That is not proof of a clean record: a project’s record may not be saved yet."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="flex flex-col border border-b-0">
          {items.map((p) => (
            <Row key={p.id} p={p} />
          ))}
        </ul>
      )}

      {list.isFetchNextPageError ? (
        <LoadError message="Could not load more projects." onRetry={() => void list.fetchNextPage()} retrying={list.isFetchingNextPage} />
      ) : (
        list.hasNextPage && (
          <Button variant="outline" size="sm" className="max-md:h-10" disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
            {list.isFetchingNextPage ? "Loading…" : `Show more · ${num(total - items.length)} left`}
          </Button>
        )
      )}
    </>
  );
}

/** Projects whose saved GujRERA track record lists an open complaint, an open authority action or a penalty notice. */
export default function ComplaintsList({ initial }: { initial: ComplaintsListState }) {
  const { data: session, isPending } = authClient.useSession();
  return (
    <div className="h-full overflow-y-auto">
      <div className="flex w-full flex-col gap-4 p-4 max-md:pb-24">
        <div className="flex max-w-prose flex-col gap-1">
          <h1 className="text-2xl font-semibold max-md:text-xl">RERA complaints</h1>
          <p className="text-sm text-muted-foreground">
            Projects where GujRERA lists open complaints, open authority actions or penalty notices. These are cases
            before the RERA authority, not court cases. A complaint is an allegation, not a finding.
          </p>
        </div>

        {isPending ? (
          <>
            <RowsSkeleton />
            <span role="status" className="sr-only">
              Loading RERA complaints…
            </span>
          </>
        ) : session ? (
          <Results initial={initial} />
        ) : (
          <LoginPrompt
            title="Log in to see RERA complaints"
            description="Search projects by open complaints, authority actions and penalty notices after you log in."
          />
        )}

        <p className="max-w-prose text-xs text-muted-foreground">
          Authority actions are cases GujRERA started itself. Whether a penalty notice has been paid is not known.
          Source:{" "}
          <a href="https://gujrera.gujarat.gov.in/" target="_blank" rel="noreferrer" className="underline underline-offset-4">
            GujRERA
          </a>{" "}
          Promoter Track Records, fetched on the date shown on each project. Figures are as GujRERA reports them;
          NiveshGhar cannot verify them.
        </p>
      </div>
      <ScrollToTop />
    </div>
  );
}
