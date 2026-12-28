import type { TrackFlag } from "@niveshghar/api/developer/types";
import { Badge } from "@niveshghar/ui/components/badge";
import { cn } from "@niveshghar/ui/lib/utils";

/** The server's reasons for a project's risk, one chip each. The words carry the meaning; the colour repeats it. */
export function TrackFlags({ flags }: { flags: TrackFlag[] }) {
  return (
    <span className="flex flex-wrap gap-1.5 pt-0.5">
      {flags.map((f) => (
        <Badge
          key={f.text}
          variant={f.tone === "problem" ? "destructive" : "outline"}
          className={cn(
            "h-auto whitespace-normal text-left",
            f.tone === "watch" && "border-warning/40 text-warning",
            f.tone === "unknown" && "text-muted-foreground",
          )}
        >
          {f.text}
        </Badge>
      ))}
    </span>
  );
}
