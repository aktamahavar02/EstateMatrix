"use client";

import { PROPERTY_LABELS } from "@niveshghar/api/rera/property-types";
import { Badge } from "@niveshghar/ui/components/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@niveshghar/ui/components/tooltip";
import { InfoIcon } from "lucide-react";
import { useState } from "react";
import type { Property } from "./types";

function explanation(source?: string | null) {
  switch (source) {
    case "rera":
      return "This property type comes from RERA records.";
    case "manual":
      return "This property type was manually reviewed.";
    case "inferred":
      return "This property type was inferred from RERA project details and may be inaccurate.";
    default:
      return "Property types are based on RERA records and building details. Some are automatically inferred and may be inaccurate.";
  }
}

export function PropertyTypeBeta({ source }: { source?: string | null }) {
  const [open, setOpen] = useState(false);
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        type="button"
        aria-label="Beta · About property types"
        closeOnClick={false}
        onClick={(event) => {
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
          setOpen(true);
        }}
        onBlur={() => setOpen(false)}
        className="relative inline-flex min-h-6 shrink-0 cursor-help items-center rounded-full focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Badge variant="beta">
          <span className="relative top-px">Beta</span>
          <InfoIcon aria-hidden />
        </Badge>
      </TooltipTrigger>
      <TooltipContent className="max-w-64 whitespace-normal text-left font-normal">
        {explanation(source)}
      </TooltipContent>
    </Tooltip>
  );
}

export function PropertyTypeBadges({ project }: { project: Property }) {
  if (!project.propertyTypes?.length) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {project.propertyTypes.map((type) => (
        <Badge variant="secondary" key={type}>{PROPERTY_LABELS[type]}</Badge>
      ))}
      <PropertyTypeBeta source={project.classificationSource} />
    </span>
  );
}
