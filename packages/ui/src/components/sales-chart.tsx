"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "./chart";

export default function SalesChart({ points }: { points: { q: string; value: number }[] }) {
  const data = points.map(({ q, value }, i) => ({
    period: q.replace("-", " "),
    units: value,
    delta: i ? value - points[i - 1]!.value : null,
    partial: i === points.length - 1,
    fill: i === points.length - 1 ? "var(--chart-partial)" : "var(--color-units)",
  }));
  return (
    <ChartContainer config={{ units: { label: "Booked units", color: "var(--chart-bookings)" } }}
      className="aspect-auto h-52 w-full">
      <BarChart accessibilityLayer data={data} margin={{ right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="period" axisLine={false} tickLine={false} tickMargin={8} minTickGap={16}
          tickFormatter={(s: string) => `${s.slice(-2)} ’${s.slice(2, 4)}`} />
        <YAxis axisLine={false} tickLine={false} width={40} allowDecimals={false} />
        <ChartTooltip content={<ChartTooltipContent formatter={(value, _, item) => {
          const { delta, partial } = item.payload;
          return <div className="flex flex-col gap-1">
            <strong>{Number(value).toLocaleString("en-IN")} {value === 1 ? "unit" : "units"} booked</strong>
            {partial ? <span>Possibly incomplete quarter</span> : delta != null && (
              <span>{delta > 0 ? "+" : ""}{delta.toLocaleString("en-IN")} vs previous quarter</span>
            )}
          </div>;
        }} />} />
        <Bar dataKey="units" radius={[4, 4, 0, 0]} maxBarSize={52} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );
}
