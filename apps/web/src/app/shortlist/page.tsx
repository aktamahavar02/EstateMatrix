import { ProjectCollection } from "@/components/properties/shortlist";

export const metadata = { title: "Project list", robots: { index: false, follow: false } };

export default async function ShortlistPage({ searchParams }: { searchParams: Promise<{ ids?: string | string[] }> }) {
  const { ids } = await searchParams;
  const shared = ids === undefined ? null : typeof ids !== "string" ? [] :
    [...new Set(ids.split(",").filter((id) => /^[1-9]\d{0,9}$/.test(id)).map(Number).filter((n) => n <= 2147483647))];
  return <ProjectCollection shared={shared && shared.length > 100 ? [] : shared} />;
}
