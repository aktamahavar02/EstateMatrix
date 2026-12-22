import { ChevronRightIcon } from "lucide-react";

export function Breadcrumb({ children }: React.PropsWithChildren) {
  return (
    <nav aria-label="Breadcrumb" data-slot="breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-xs text-muted-foreground">{children}</ol>
    </nav>
  );
}

export function BreadcrumbItem({ children }: React.PropsWithChildren) {
  return <li className="inline-flex shrink-0 items-center hover:text-foreground">{children}</li>;
}

export function BreadcrumbSeparator() {
  return <li role="presentation" aria-hidden><ChevronRightIcon className="size-3" /></li>;
}

export function BreadcrumbPage({ children }: React.PropsWithChildren) {
  return <li aria-current="page" className="truncate text-foreground">{children}</li>;
}
