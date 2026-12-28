import ComplaintsList from "@/components/complaints/complaints-list";
import { complaintsListState } from "@/components/complaints/list-state";

export const metadata = { title: "RERA complaints", robots: { index: false, follow: true } };

export default async function ComplaintsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; kind?: string | string[] }>;
}) {
  return <ComplaintsList initial={complaintsListState(await searchParams)} />;
}
