import { redirect } from "next/navigation";
import { mapSearchHref } from "@/lib/project-route";

export default async function LegacyPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  redirect(mapSearchHref(await searchParams));
}
