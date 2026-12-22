"use client";
import { useQuery } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";
import dynamic from "next/dynamic";
import { Card, CardHeader, CardTitle, CardContent } from "@niveshghar/ui/components/card";
import type { ProjectBasic } from "./types";
import { salesSeries } from "./sales-series";

const SalesChart = dynamic(() => import("@niveshghar/ui/components/sales-chart"), { ssr: false });

const number = (n: number) => n.toLocaleString("en-IN");

function Sales({ basic }: { basic: ProjectBasic }) {
  const sales = useQuery(trpc.rera.sales.queryOptions({ id: basic.project.id }));
  if (sales.isPending) return <p>Loading agreement dates…</p>;
  if (sales.isError) return <button className="underline" onClick={() => sales.refetch()}>Retry loading sales</button>;
  const asOf = basic.inventory?.asOf;
  const series = salesSeries(sales.data, asOf);
  if (!series) return <p>No dated bookings are available for this project.</p>;
  const { points, completed, average, total, missing } = series;
  return (
    <>
      {average != null && <p><strong className="text-2xl tabular-nums">{average.toFixed(1)}</strong> units per quarter
        <span className="block text-xs text-muted-foreground">Average for {completed[0]?.q} through {completed.at(-1)?.q}</span></p>}
      <SalesChart points={points} />
      <p className="text-xs text-muted-foreground">
        Based on {number(total)} dated agreements for currently booked units. {missing > 0 && `${number(missing)} without usable dates excluded. `}
        Zero means no recorded agreements. The last quarter may be incomplete and is excluded from the average.
        {asOf && ` Inventory reported ${asOf}.`}
      </p>
    </>
  );
}

export function SalesVelocity({ basic }: { basic: ProjectBasic }) {
  return (
    <Card className="min-w-0 lg:col-span-2">
      <CardHeader><CardTitle>Sales velocity</CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Sales basic={basic} />
      </CardContent>
    </Card>
  );
}
