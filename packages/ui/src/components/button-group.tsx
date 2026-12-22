import { cn } from "@niveshghar/ui/lib/utils";

export function ButtonGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div role="group" data-slot="button-group"
      className={cn("flex w-fit shrink-0 items-stretch [&>*+*]:-ml-px [&>*:focus-visible]:z-10", className)}
      {...props}
    />
  );
}
