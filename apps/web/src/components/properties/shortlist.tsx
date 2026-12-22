"use client";
import { VISIT_STATUSES, type VisitStatus } from "@niveshghar/api/rera/shortlist";
import { cn } from "@niveshghar/ui/lib/utils";
import { Field, FieldDescription, FieldLabel } from "@niveshghar/ui/components/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@niveshghar/ui/components/select";
import { Textarea } from "@niveshghar/ui/components/textarea";
import { InputGroup, InputGroupInput, InputGroupAddon, InputGroupButton } from "@niveshghar/ui/components/input-group";
import { Button } from "@niveshghar/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@niveshghar/ui/components/dialog";
import { useMutation, useQuery } from "@tanstack/react-query";
import { NotebookPenIcon, Share2Icon } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { queryClient, trpc } from "@/utils/trpc";
import { useCompareList } from "./compare-list";
import { ResultNavigation } from "./result-navigation";
import { useResultsView } from "./use-results-view";
import ProjectRow, { ProjectCard } from "./project-row";
import { clearRecent, readRecent } from "./recent";

const statusColors: Record<VisitStatus, string> = {
  Interested: "bg-blue-100 text-blue-900 hover:bg-blue-200 dark:bg-blue-400/15 dark:text-blue-200 dark:hover:bg-blue-400/25",
  "Visit planned": "bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25",
  Visited: "bg-emerald-100 text-emerald-900 hover:bg-emerald-200 dark:bg-emerald-400/15 dark:text-emerald-200 dark:hover:bg-emerald-400/25",
  Rejected: "bg-rose-100 text-rose-900 hover:bg-rose-200 dark:bg-rose-400/15 dark:text-rose-200 dark:hover:bg-rose-400/25",
};

export function VisitSelect({ value, onChange, filter = false, id }: {
  value: string;
  onChange: (value: string) => void;
  filter?: boolean;
  id?: string;
}) {
  const items = [
    { value: "", label: filter ? "All visit statuses" : "No status" },
    ...VISIT_STATUSES.map((status) => ({ value: status, label: status })),
    ...(filter ? [{ value: "Uncategorized", label: "Uncategorized" }] : []),
  ];
  const display = (v: string) => {
    const status = VISIT_STATUSES.find((item) => item === v);
    return status
      ? <span className={cn("rounded-sm px-1.5 py-0.5", statusColors[status])}>{status}</span>
      : items.find((item) => item.value === v)?.label;
  };
  return (
    <Select items={items} value={value} onValueChange={(v) => onChange(v ?? "")}>
      <SelectTrigger id={id} aria-label={filter ? "Filter visit status" : "Visit status"}
        className={filter ? "min-w-40" : "h-10 w-full"}>
        <SelectValue>{display(value)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>{display(item.value)}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

type Entry = { note: string | null; status: string | null };

export function ShortlistEditor({ id, name, entry }: { id: number; name: string; entry: Entry }) {
  const fieldId = useId();
  const savedStatus = VISIT_STATUSES.find((v) => v === entry.status) ?? null;
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<VisitStatus | null>(null);
  const mutation = useMutation(trpc.rera.editShortlist.mutationOptions({
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: trpc.rera.shortlist.pathKey() });
      setOpen(false);
      toast.success("Shortlist updated");
    },
    onError: (error) => toast.error(error.message),
  }));
  return (
    <div className="flex items-center gap-2 border-b bg-muted/30 px-2 py-1">
      <Button size="sm" variant="ghost" className={cn("shrink-0", savedStatus && statusColors[savedStatus])}
        aria-label={`Edit notes and status for ${name}, ${savedStatus ?? "no status"}`} onClick={() => {
        setNote(entry.note ?? "");
        setStatus(savedStatus);
        setOpen(true);
      }}>
        <NotebookPenIcon /> {entry.status || "Notes & status"}
      </Button>
      <span className="truncate text-xs text-muted-foreground">{entry.note}</span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>{name}</DialogTitle>
          <DialogDescription>Only you can see your notes and visit status. Removing the project from Saved deletes both.</DialogDescription>
          <form className="grid gap-4" onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate({ id, note, status });
          }}>
            <Field>
              <FieldLabel htmlFor={fieldId}>Visit status</FieldLabel>
              <VisitSelect id={fieldId} value={status ?? ""}
                onChange={(v) => setStatus(VISIT_STATUSES.find((item) => item === v) ?? null)} />
            </Field>
            <Field>
              <FieldLabel htmlFor={fieldId + "-notes"}>Private notes</FieldLabel>
              <Textarea id={fieldId + "-notes"} aria-describedby={fieldId + "-count"}
                className="min-h-32 max-h-60 resize-y" maxLength={2000} value={note}
                onChange={(e) => setNote(e.target.value)} placeholder="Questions for the builder, site visit details…" />
              <FieldDescription id={fieldId + "-count"} className="text-right tabular-nums">
                {note.length} / 2,000 characters
              </FieldDescription>
            </Field>
            <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Saving…" : "Save changes"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ShareShortlist({ ids }: { ids: number[] }) {
  const [link, setLink] = useState("");
  return (
    <>
      <Button size="sm" variant="outline" disabled={!ids.length}
        onClick={() => setLink(`${location.origin}/shortlist?ids=${ids.join(",")}`)}>
        <Share2Icon /> Share ({ids.length})
      </Button>
      <Dialog open={!!link} onOpenChange={(open) => { if (!open) setLink(""); }}>
        <DialogContent>
          <DialogTitle>Share matching projects</DialogTitle>
          <DialogDescription>Anyone with this link can see these projects. Notes, visit status and future changes stay private.</DialogDescription>
          {ids.length > 100 ? <p>Use filters to narrow the shortlist to 100 projects or fewer.</p> : <>
            <InputGroup>
              <InputGroupInput aria-label="Shortlist link" value={link} readOnly onFocus={(e) => e.target.select()} />
              <InputGroupAddon align="inline-end">
                <InputGroupButton variant="secondary" onClick={async () => {
                  try { await navigator.clipboard.writeText(link); toast.success("Link copied"); }
                  catch { toast.error("Select the link and copy it manually."); }
                }}>Copy link</InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </>}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ProjectCollection({ shared }: { shared: number[] | null }) {
  const [recent, setRecent] = useState<number[]>([]);
  useEffect(() => { if (!shared) setRecent(readRecent()); }, [shared]);
  const { view, toggle } = useResultsView();
  const Project = view === "grid" ? ProjectCard : ProjectRow;
  const ids = shared ?? recent;
  const compare = useCompareList();
  const list = useQuery({ ...trpc.rera.publicList.queryOptions({ ids }), enabled: !!ids.length });
  const rows = ids.map((id) => list.data?.find((r) => r.project.id === id));
  return (
    <section className="mx-auto max-w-4xl space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{shared ? "Shared shortlist" : "Recently viewed"}</h1>
        {!!ids.length && toggle}
        {!shared && !!ids.length && <Button variant="outline" size="sm" onClick={() => { clearRecent(); setRecent([]); }}>Clear history</Button>}
      </div>
      <ResultNavigation scope={JSON.stringify(["shortlist", shared])} length={list.data?.length ?? 0} more={false} busy={list.isFetching} load={() => {}} />
      {compare.length > 1 && <Link className="inline-block text-sm underline" href={`/compare?ids=${compare.join(",")}`}>Compare selected ({compare.length})</Link>}
      <p className="text-sm text-muted-foreground">{shared ? "Save any project to your own shortlist or select up to three to compare." : "Your last 20 project pages on this device."}</p>
      {!ids.length ? <p>{shared ? "This link has no valid project IDs." : "Open a project to see it here."}</p>
        : list.isPending ? <p>Loading projects…</p> : list.isError ? <Button onClick={() => list.refetch()}>Retry loading</Button> :
        <ul className={view === "grid" ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" : "border"}>{rows.map((row, i) => row ?
          <Project key={row.project.id} p={row.project} inventory={row.inventory ?? undefined} />
          : <li className="p-3" key={ids[i]}>Project unavailable</li>)}</ul>}
      <Link className="inline-block text-sm underline" href="/projects">Search projects</Link>
    </section>
  );
}
