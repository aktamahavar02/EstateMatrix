import { Loader2Icon } from "lucide-react";
import { cn } from "@niveshghar/ui/lib/utils";

export function Spinner({ className, ...props }: React.ComponentProps<typeof Loader2Icon>) {
  return <Loader2Icon data-slot="spinner" aria-hidden className={cn("size-4 animate-spin motion-reduce:animate-none", className)} {...props} />;
}
