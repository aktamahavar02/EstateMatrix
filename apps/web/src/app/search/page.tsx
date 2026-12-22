import { Suspense } from "react";
import Loader from "@/components/loader";
import MapSearch from "@/components/properties/map-search";

export const metadata = { title: "Search projects on the map", alternates: { canonical: "/search" } };

export default function SearchPage() {
  return <Suspense fallback={<Loader />}><MapSearch /></Suspense>;
}
