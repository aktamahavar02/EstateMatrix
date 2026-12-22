"use client";
import { ToggleGroup, ToggleGroupItem } from "@niveshghar/ui/components/toggle-group";
import { LayoutGridIcon, ListIcon } from "lucide-react";
import { useEffect, useState } from "react";

const VIEW_KEY = "niveshghar:results-view";

export function useResultsView({ mapToolbar = false } = {}) {
  // List or picture grid, remembered in this browser.
  const [view, setView] = useState<"list" | "grid">("grid");
  useEffect(() => {
    try {
      if (localStorage.getItem(VIEW_KEY) === "list") setView("list");
    } catch {
      // Storage is optional.
    }
  }, []);
  const pickView = (v: "list" | "grid") => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      // Keep the selection for this visit.
    }
  };
  const toggle = (
    <ToggleGroup<"list" | "grid"> aria-label="Show results as" spacing={0}
      value={[view]} onValueChange={([next]) => { if (next) pickView(next); }}
      className="shrink-0 border">
      {(["list", "grid"] as const).map((v) => (
        <ToggleGroupItem
          key={v}
          value={v}
          className={mapToolbar ? "h-[30px] w-8 max-md:size-10" : "size-9"}
          aria-label={v === "list" ? "List" : "Grid with pictures"}
          title={v === "list" ? "List" : "Grid with pictures"}
        >
          {v === "list" ? <ListIcon /> : <LayoutGridIcon />}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
  return { view, toggle };
}
