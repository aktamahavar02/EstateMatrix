"use client";

import { Progress } from "@niveshghar/ui/components/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@niveshghar/ui/components/tooltip";
import { cn } from "@niveshghar/ui/lib/utils";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const PercentageChart = dynamic(() => import("@niveshghar/ui/components/percentage-chart"), { ssr: false });

export function MetricBar({ metric, label, value, detail, caption, className }: {
  metric: "construction" | "bookings" | "planned" | "expenditure";
  label: string;
  value: number;
  detail?: string;
  caption?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  // Large developer and construction lists can contain hundreds of individual bars.
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting), { rootMargin: "160px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const color = `var(--chart-${metric})`;
  const percent = value.toLocaleString("en-IN", { maximumFractionDigits: 2 }) + "%";
  const text = [label, percent, detail].filter(Boolean).join(" · ");
  return (
    <div className={cn("min-w-0 w-full", className)} ref={ref}>
      {caption && <div className="flex justify-between gap-2 text-xs">
        <span>{label}</span><span className="tabular-nums text-muted-foreground">{caption}</span>
      </div>}
      <Tooltip>
        <TooltipTrigger render={<div tabIndex={0} role="img" aria-label={text} className="relative flex h-4 items-center" />}>
          <div aria-hidden className="pointer-events-none w-full">
            {visible ? <PercentageChart value={value} color={color} /> : <Progress
              style={{ color }}
              className="[&_[data-slot=progress-indicator]]:bg-current [&_[data-slot=progress-track]]:bg-border"
              value={Math.min(100, value)} />}
          </div>
        </TooltipTrigger>
        <TooltipContent>{text}</TooltipContent>
      </Tooltip>
    </div>
  );
}
