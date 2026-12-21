import { PROPERTY_LABELS } from "@niveshghar/api/rera/property-types";
import { Badge } from "@niveshghar/ui/components/badge";
import type { Property } from "./types";

export function PropertyTypeBadges({ project }: { project: Property }) {
  if (!project.propertyTypes?.length) return null;
  const source = project.classificationSource === "rera" ? "From RERA records"
    : project.classificationSource === "manual" ? "Manually reviewed" : "Inferred from project details";
  return (
    <span className="inline-flex flex-wrap items-center gap-1" title={source}>
      {project.propertyTypes.map((type) => (
        <Badge variant="secondary" key={type}>{PROPERTY_LABELS[type]}</Badge>
      ))}
      <span className="text-[10px] font-medium text-muted-foreground">
        {project.classificationSource === "inferred" && "Inferred · "}Beta
      </span>
    </span>
  );
}
