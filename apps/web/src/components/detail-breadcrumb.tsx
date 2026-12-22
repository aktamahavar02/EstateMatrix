import { Breadcrumb, BreadcrumbItem, BreadcrumbPage, BreadcrumbSeparator } from "@niveshghar/ui/components/breadcrumb";
import Link from "next/link";

export function DetailBreadcrumb({ section, name }: { section: "Projects" | "Developers"; name: string }) {
  return (
    <Breadcrumb>
      <BreadcrumbItem><Link href="/">Home</Link></BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem><Link href={section === "Projects" ? "/projects" : "/developers"}>{section}</Link></BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbPage>{name}</BreadcrumbPage>
    </Breadcrumb>
  );
}
