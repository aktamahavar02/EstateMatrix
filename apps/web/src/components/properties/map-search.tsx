"use client";
import { useSearchParams } from "next/navigation";
import PropertyExplorerLoader from "./property-map-loader";

export default function MapSearch() {
  const q = useSearchParams().get("q")?.trim().slice(0, 100) ?? "";
  return <PropertyExplorerLoader q={q} />;
}
