"use client";

import { useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { DownloadIcon, FileTextIcon, SearchIcon } from "lucide-react";
import { Badge } from "@niveshghar/ui/components/badge";
import { Button } from "@niveshghar/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@niveshghar/ui/components/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@niveshghar/ui/components/dialog";
import { Empty, EmptyHeader, EmptyTitle } from "@niveshghar/ui/components/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@niveshghar/ui/components/input-group";
import { Skeleton } from "@niveshghar/ui/components/skeleton";
import { cn } from "@niveshghar/ui/lib/utils";

import { queryClient } from "@/utils/trpc";
import type { ProjectDetail } from "./detail";
import { PdfPages } from "./pdf-pages";
import { photoUrl } from "./photos";
import { documentGroups, initialDocument, projectDocuments, type DocumentGroup, type ProjectDocument } from "./project-documents";

/**
 * Bytes received per file, outside React: a download keeps running in the query cache when the tab unmounts, and
 * the remounted tab must still see its count. GujRERA streams files chunked with no Content-Length, so the total
 * is unknown and only the count can be shown.
 */
const pdfBytes = new Map<string, number>();
const pdfListeners = new Set<() => void>();
const subscribePdfBytes = (fn: () => void) => {
  pdfListeners.add(fn);
  return () => void pdfListeners.delete(fn);
};

// A PDF query holds an object URL; give it back when the cache drops the query.
queryClient.getQueryCache().subscribe((e) => {
  if (e.type === "removed" && e.query.queryKey[0] === "gujrera-pdf" && typeof e.query.state.data === "string") {
    URL.revokeObjectURL(e.query.state.data);
  }
});

/**
 * A filed PDF shown in the page. GujRERA's file URL cannot be framed (X-Frame-Options: SAMEORIGIN) and is sent as a
 * download, but it allows cross-origin fetches, so the browser fetches the file and frames a local copy. The file
 * downloads when this mounts, once per page visit.
 */
function PdfView({ uid, title, className }: { uid: string; title: string; className: string }) {
  const loaded = useSyncExternalStore(subscribePdfBytes, () => pdfBytes.get(uid) ?? 0, () => 0);
  const pdf = useQuery({
    queryKey: ["gujrera-pdf", uid],
    staleTime: Infinity,
    queryFn: async () => {
      const res = await fetch(photoUrl(uid));
      if (!res.ok || !res.body) throw new Error(`GujRERA answered ${res.status}`);
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let bytes = 0;
      for (const reader = res.body.getReader(); ; ) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        bytes += value.byteLength;
        pdfBytes.set(uid, bytes);
        for (const fn of pdfListeners) fn();
      }
      // The response says application/pdf but as an attachment; a typed Blob lets the frame preview it. The object
      // URL lives as long as the query (revoked above), so a cached file shows at once, with no loader flash.
      return URL.createObjectURL(new Blob(chunks, { type: "application/pdf" }));
    },
  });

  if (pdf.isError) {
    return (
      <p className="text-sm text-muted-foreground">GujRERA did not send this file. Use Download, or try again later.</p>
    );
  }
  if (!pdf.data) {
    return (
      <div className="relative">
        <Skeleton className={className} />
        <p
          role="status"
          className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground tabular-nums"
        >
          {loaded ? `Loading from GujRERA… ${(loaded / 1048576).toFixed(1)} MB` : "Connecting to GujRERA…"}
        </p>
      </div>
    );
  }
  return <PdfPages url={pdf.data} title={title} className={className} />;
}

const groupColor: Record<DocumentGroup, string> = {
  Brochure: "text-(--chart-expenditure)",
  "Plans & specifications": "text-(--chart-bookings)",
  Legal: "text-warning",
  Approvals: "text-success",
  Compliance: "text-(--chart-fees)",
};

function Download({ doc, compact }: { doc: ProjectDocument; compact?: boolean }) {
  if (!doc.uid) return null;
  return (
    <Button
      nativeButton={false}
      render={<a href={photoUrl(doc.uid)} target="_blank" rel="noreferrer" />}
      variant={compact ? "ghost" : "outline"}
      size={compact ? "icon" : "sm"}
      aria-label={`Download ${[doc.name, doc.detail].filter(Boolean).join(" · ")}`}
      title="Download from GujRERA"
    >
      <DownloadIcon />
      {!compact && "Download"}
    </Button>
  );
}

const FIRST_ROWS = 8;

function DocumentList({ group, rows, selected, onSelect }: {
  group: DocumentGroup;
  rows: ProjectDocument[];
  selected?: ProjectDocument;
  onSelect: (doc: ProjectDocument) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  if (!rows.length) return null;
  return (
    <section className="flex flex-col gap-1">
      <h3 className="flex items-center gap-2 text-sm font-medium">
        <FileTextIcon className={cn("size-4", groupColor[group])} />
        {group}
        <span className="text-xs text-muted-foreground tabular-nums">{rows.length}</span>
      </h3>
      <ul className="divide-y">
        {(expanded ? rows : rows.slice(0, FIRST_ROWS)).map((doc, i) => (
          <li key={i} className="flex items-center justify-between gap-1 py-1">
            <div className="min-w-0 flex-1">
              {doc.uid ? (
                <Button
                  variant={selected === doc ? "secondary" : "ghost"}
                  className="h-auto min-h-8 w-full justify-start px-1 py-1.5 text-left whitespace-normal max-md:h-auto max-md:min-h-10"
                  aria-label={[doc.name, doc.detail].filter(Boolean).join(" · ")}
                  aria-pressed={selected === doc}
                  onClick={() => onSelect(doc)}
                >
                  <span className="break-words">{doc.name}</span>
                </Button>
              ) : <p className="flex flex-wrap items-center gap-2 px-1 text-sm">
                {doc.name} <Badge variant="outline">No file</Badge>
              </p>}
              {doc.detail && <p className="px-1 pb-1 text-xs break-words text-muted-foreground">{doc.detail}</p>}
            </div>
            <Download doc={doc} compact />
          </li>
        ))}
      </ul>
      {rows.length > FIRST_ROWS && (
        <Button variant="outline" size="sm" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? "Show fewer" : `Show all ${rows.length}`}
        </Button>
      )}
    </section>
  );
}

function subscribeDesktop(onChange: () => void) {
  const desktop = window.matchMedia("(min-width: 1024px)");
  desktop.addEventListener("change", onChange);
  return () => desktop.removeEventListener("change", onChange);
}

export function DocumentLibrary({ d, initialSection }: { d: ProjectDetail; initialSection?: string | null }) {
  const desktop = useSyncExternalStore(subscribeDesktop, () => window.matchMedia("(min-width: 1024px)").matches, () => false);
  const entries = projectDocuments(d);
  const [query, setQuery] = useState("");
  // A refresh can reorder the archive or add newer filings. Never switch an open preview to another file.
  const [picked, setPicked] = useState<ProjectDocument | null>(() => initialDocument(entries, initialSection) ?? null);
  const selected = picked && entries.find((x) => x.uid === picked.uid && x.name === picked.name && x.detail === picked.detail);
  const needle = query.toLowerCase().trim();
  const matches = entries.filter((doc) => [doc.name, doc.group, doc.label, doc.detail].join(" ").toLowerCase().includes(needle));
  const preview = selected?.uid && (
    <PdfView key={selected.uid} uid={selected.uid} title={selected.name} className="h-[calc(100dvh-15rem)] min-h-48 w-full lg:h-[60vh]" />
  );
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Project documents</CardTitle>
        <CardDescription>Choose a record to preview it or download the original from GujRERA.</CardDescription>
      </CardHeader>
      <CardContent className="grid min-w-0 gap-5 lg:grid-cols-[minmax(16rem,30%)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <InputGroup className="sm:max-w-sm">
            <InputGroupInput type="search" placeholder="Search documents, blocks or years" aria-label="Search documents"
              value={query} onChange={(event) => setQuery(event.target.value)} />
            <InputGroupAddon><SearchIcon /></InputGroupAddon>
          </InputGroup>
          {!matches.length ? (
            <Empty role="status">
              <EmptyHeader><EmptyTitle>{needle ? "No matching documents" : "No documents filed"}</EmptyTitle></EmptyHeader>
              {needle && <Button variant="outline" onClick={() => setQuery("")}>Clear search</Button>}
            </Empty>
          ) : (
            <div className="grid items-start gap-5 sm:grid-cols-2 lg:max-h-[70vh] lg:grid-cols-1 lg:overflow-y-auto lg:pr-2">
              {documentGroups.map((group) => (
                <DocumentList key={group} group={group} rows={matches.filter((x) => x.group === group)}
                  selected={selected ?? undefined} onSelect={setPicked} />
              ))}
            </div>
          )}
        </div>
        {desktop && !selected && (
          <Empty className="min-h-48 bg-muted">
            <EmptyHeader>
              <EmptyTitle>{entries.some((doc) => doc.uid) ? "Select a document to preview" : "No files available to preview"}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
        {selected && (desktop ? (
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="mr-auto text-sm font-medium break-words">{selected.name}</h3>
              <Download doc={selected} />
            </div>
            {selected.detail && <p className="text-xs break-words text-muted-foreground">{selected.detail}</p>}
            {preview}
          </div>
        ) : (
          <Dialog open onOpenChange={(open) => { if (!open) setPicked(null); }}>
            <DialogContent className="h-dvh max-w-full overflow-y-auto sm:max-w-full">
              <DialogHeader>
                <DialogTitle>{selected.name}</DialogTitle>
                <DialogDescription>{selected.detail || selected.group}</DialogDescription>
              </DialogHeader>
              {preview}
              <Download doc={selected} />
            </DialogContent>
          </Dialog>
        ))}
      </CardContent>
    </Card>
  );
}
