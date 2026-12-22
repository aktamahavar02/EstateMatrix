"use client";

import { useId } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "./chart";

const config = {
  reported: { label: "Reported", color: "var(--chart-construction)" },
  planned: { label: "Planned", color: "var(--chart-planned)" },
} satisfies ChartConfig;

export default function ProgressArea({ points }: { points: { label: string; value: number }[] }) {
  const gradient = useId().replace(/:/g, "");
  const now = Date.now();
  // GujRERA labels quarters with their starting month, e.g. January 2026.
  const last = points.findLastIndex((point) => !(Date.parse(`1 ${point.label}`) > now));
  const data = points.map(({ label, value }, i) => ({
    label,
    reported: i <= last ? value : null,
    planned: i > last || (i === last && last < points.length - 1) ? value : null,
  }));
  return (
    <ChartContainer config={config} className="aspect-auto h-48 w-full">
      <AreaChart accessibilityLayer data={data} margin={{ top: 8, left: 0, right: 12, bottom: 0 }}>
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-reported)" stopOpacity={0.3} />
            <stop offset="100%" stopColor="var(--color-reported)" stopOpacity={0.03} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={20}
          interval="preserveStartEnd" tickFormatter={(label: string) => `${label.slice(0, 3)} ’${label.slice(-2)}`} />
        <YAxis width={40} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickLine={false} axisLine={false}
          tickFormatter={(value) => `${value}%`} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={(value, key, item) => {
          if (key === "planned" && item.payload.reported != null) return null;
          return <span className="flex w-full justify-between gap-4">
            {key === "reported" ? "Reported" : "Planned"} <strong>{value}%</strong>
          </span>;
        }} />} />
        <Area type="monotone" dataKey="reported" stroke="var(--color-reported)" strokeWidth={2}
          fill={`url(#${gradient})`} dot={{ r: 2.5, fill: "var(--color-reported)" }} isAnimationActive={false} />
        <Area type="monotone" dataKey="planned" stroke="var(--color-planned)" strokeWidth={2}
          strokeDasharray="5 4" fill="none" dot={{ r: 2.5, fill: "var(--background)" }} isAnimationActive={false} />
      </AreaChart>
    </ChartContainer>
  );
}
