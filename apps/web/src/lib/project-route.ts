export type ProjectView = "map" | "grid" | "list";

export function projectView(value: string | null): "grid" | "list" | null {
  return value === "grid" || value === "list" ? value : null;
}

export function mapSearchHref(params: Record<string, string | string[] | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) value.forEach((item) => query.append(key, item));
    else if (value !== undefined) query.set(key, value);
  }
  query.delete("view");
  return query.size ? `/search?${query}` as const : "/search";
}

export function projectsUrl(current: string, view: ProjectView, query: string) {
  const url = new URL(current);
  const q = query.trim().slice(0, 100);
  if (view !== "map" || q !== (url.searchParams.get("q") ?? "")) url.searchParams.delete("project");
  if (q) url.searchParams.set("q", q);
  else url.searchParams.delete("q");
  url.pathname = view === "map" ? "/search" : "/projects";
  if (view === "map") url.searchParams.delete("view");
  else url.searchParams.set("view", view);
  return url.href;
}
