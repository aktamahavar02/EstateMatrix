"use client";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { projectView } from "@/lib/project-route";
import Loader from "../loader";

const HomeList = dynamic(() => import("./home-list"), { ssr: false, loading: Loader });
const VIEW_KEY = "niveshghar:projects-view";

function preferredView(): "list" | "grid" {
  try {
    return projectView(localStorage.getItem(VIEW_KEY)) ?? "grid";
  } catch {
    return "grid";
  }
}

export default function ProjectsBrowser() {
  const params = useSearchParams();
  const requested = params.get("view");
  const [preference, setPreference] = useState<"grid" | "list" | null>(null);
  const view = projectView(requested) ?? preference;
  const q = params.get("q")?.trim().slice(0, 100) ?? "";

  useEffect(() => {
    if (!view) {
      setPreference(preferredView());
      return;
    }
    setPreference(view);
    try { localStorage.setItem(VIEW_KEY, view); } catch { /* Optional preference. */ }
  }, [view]);

  if (!view) return <Loader />;

  return <HomeList q={q} view={view} />;
}
