import { redirect } from "next/navigation";
import { mapSearchHref } from "@/lib/project-route";
import { Suspense } from "react";
import Loader from "@/components/loader";
import ProjectsBrowser from "@/components/properties/projects-browser";

export const metadata = { title: "Projects in Gujarat", alternates: { canonical: "/projects" } };

export default async function ProjectsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  if (params.view === "map") redirect(mapSearchHref(params));
  return <Suspense fallback={<Loader />}><ProjectsBrowser /></Suspense>;
}
