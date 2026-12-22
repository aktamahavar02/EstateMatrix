"use client";
import Loader from "../loader";
import dynamic from "next/dynamic";

// It reads browser storage and draws a map, so it must never render on the server.
const PropertyExplorer = dynamic(() => import("./property-explorer"), {
  ssr: false,
  loading: Loader,
});

export default function PropertyExplorerLoader({ mode = "map", q = "" }: { mode?: "map" | "saved"; q?: string }) {
  return <PropertyExplorer mode={mode} q={q} />;
}
