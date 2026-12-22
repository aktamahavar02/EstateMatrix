"use client";

import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { ChartContainer } from "./chart";

export default function PercentageChart({ value, color }: { value: number; color: string }) {
  const config = { value: { color } };
  return (
    <ChartContainer config={config} className="aspect-auto h-4 w-full" initialDimension={{ width: 64, height: 16 }}>
      <BarChart layout="vertical" data={[{ value: Math.max(0, Math.min(100, value)) }]}
        accessibilityLayer={false} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
        <XAxis type="number" hide domain={[0, 100]} />
        <YAxis type="category" hide />
        <Bar dataKey="value" fill="var(--color-value)" background={{ fill: "var(--border)" }}
          barSize={6} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );
}
