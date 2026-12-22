"use client";
import { Button } from "@niveshghar/ui/components/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@niveshghar/ui/components/input-group";
import { ToggleGroup, ToggleGroupItem } from "@niveshghar/ui/components/toggle-group";
import { LayoutGridIcon, ListIcon, SearchIcon, XIcon } from "lucide-react";
import { projectsUrl, type ProjectView } from "@/lib/project-route";

export function navigateProjects(view: ProjectView, query: string) {
  const href = projectsUrl(window.location.href, view, query);
  if (href !== window.location.href) window.history.pushState(null, "", href);
}

const views = [
  { value: "grid", label: "Grid", Icon: LayoutGridIcon },
  { value: "list", label: "List", Icon: ListIcon },
] as const;

export function ProjectsToolbar({ view, draft, change, children, saved = false }: {
  saved?: boolean;
  view: ProjectView;
  draft: string;
  change: (text: string) => void;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex shrink-0 items-center gap-2 border-b bg-background px-3 py-2 max-md:flex-wrap max-md:justify-between max-md:px-2">
      <h1 className="mr-2 text-lg font-semibold md:max-lg:sr-only">{saved ? "Saved" : view === "map" ? "Search" : "Projects"}</h1>
      <form role="search" className={saved ? "flex min-w-0 flex-1 max-md:order-last max-md:basis-full" : "flex min-w-0 flex-1 max-md:hidden"}
        onSubmit={(event) => { event.preventDefault(); if (!saved) navigateProjects(view, draft); }}>
        <InputGroup className="h-9">
          <InputGroupInput value={draft} maxLength={100} aria-label={saved ? "Search saved projects" : "Search projects"}
            placeholder={saved ? "Search saved projects, RERA no.…" : "Project, developer, area or RERA no.…"} autoComplete="off" spellCheck={false}
            onChange={(event) => change(event.target.value)} />
          {draft && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton type="button" size="icon-xs" aria-label="Clear search"
                onClick={() => { change(""); if (!saved) navigateProjects(view, ""); }}>
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        {!saved && <Button type="submit" variant="outline" size="icon" className="size-9 border-l-0" aria-label="Search">
          <SearchIcon />
        </Button>}
      </form>
      {view !== "map" && <ToggleGroup<"grid" | "list"> aria-label="Project view" spacing={0} className="shrink-0 border bg-muted/40 max-md:mr-auto"
        value={[view]} onValueChange={([next]) => { if (next) navigateProjects(next, draft); }}>
        {views.map(({ value, label, Icon }) => (
          <ToggleGroupItem key={value} value={value}
            className="h-[34px] gap-1.5 text-muted-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground max-md:h-10 max-sm:gap-1">
            <Icon className="max-[380px]:hidden" />{label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>}
      {children}
    </header>
  );
}
