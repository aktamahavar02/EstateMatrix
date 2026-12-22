"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "./chart";

const amount = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const builder = { color: "var(--chart-principal)" };
const interest = { label: "Interest", color: "var(--chart-interest)" };

export function RepaymentChart({ rows }: {
  rows: { year: number; principal: number; interest: number; balance: number; paid: number }[];
}) {
  return (
    <ChartContainer className="aspect-auto h-52 w-full"
      config={{ principal: { label: "Principal", ...builder }, interest }}>
      <BarChart data={rows} accessibilityLayer margin={{ left: 4, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="year" axisLine={false} tickLine={false} tickMargin={8} />
        <YAxis axisLine={false} tickLine={false} width={68}
          tickFormatter={(v: number) => "₹" + v.toLocaleString("en-IN", { notation: "compact" })} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, payload) => `Year ${payload[0]?.payload.year}`}
          formatter={(value, key, item) => <div className="flex w-full flex-col gap-1">
            <div className="flex justify-between gap-4">{key === "principal" ? "Principal" : "Interest"}<strong>{amount(Number(value))}</strong></div>
            {key === "interest" && <>
              <div className="flex justify-between gap-4 border-t pt-1">Total paid<strong>{amount(item.payload.paid)}</strong></div>
              <div className="flex justify-between gap-4">Balance left<strong>{amount(item.payload.balance)}</strong></div>
            </>}
          </div>} />} />
        <Bar dataKey="principal" stackId="paid" fill="var(--color-principal)" maxBarSize={44} isAnimationActive={false} />
        <Bar dataKey="interest" stackId="paid" fill="var(--color-interest)" radius={[3, 3, 0, 0]} maxBarSize={44} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );
}

const costs = {
  price: { label: "Builder", ...builder },
  interest: { ...interest, label: "Loan interest" },
  charges: { label: "Taxes and fees", color: "var(--chart-fees)" },
};

export function CostSplitChart({ parts }: { parts: Record<keyof typeof costs, number> }) {
  const total = parts.price + parts.interest + parts.charges;
  if (!total) return null;
  return (
    <ChartContainer config={costs} className="aspect-auto h-8 w-full">
      <BarChart accessibilityLayer layout="vertical" data={[{ label: "Total cost", ...parts }]} margin={{}}>
        <XAxis type="number" hide domain={[0, total]} />
        <YAxis type="category" dataKey="label" hide />
        <ChartTooltip cursor={false} content={<ChartTooltipContent labelFormatter={() => `Total ${amount(total)}`}
          formatter={(value, key) => <div className="flex w-full items-center justify-between gap-4">
            {costs[key as keyof typeof costs].label}
            <strong>{amount(Number(value))} · {(Number(value) * 100 / total).toFixed(1)}%</strong>
          </div>} />} />
        {Object.keys(costs).map((key) => (
          <Bar key={key} dataKey={key} stackId="cost" fill={`var(--color-${key})`} isAnimationActive={false} />
        ))}
      </BarChart>
    </ChartContainer>
  );
}
