"use client";
import { Button } from "@niveshghar/ui/components/button";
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
    <div className="flex shrink-0 border" role="group" aria-label="Show results as">
      {(["list", "grid"] as const).map((v) => (
        <Button
          key={v}
          variant={view === v ? "secondary" : "ghost"}
          size="icon"
          className={mapToolbar ? "h-[30px] w-8 rounded-none max-md:size-10" : "size-9 rounded-none"}
          aria-label={v === "list" ? "List" : "Grid with pictures"}
          title={v === "list" ? "List" : "Grid with pictures"}
          aria-pressed={view === v}
          onClick={() => pickView(v)}
        >
          {v === "list" ? <ListIcon /> : <LayoutGridIcon />}
        </Button>
      ))}
    </div>
  );
  return { view, toggle };
}
