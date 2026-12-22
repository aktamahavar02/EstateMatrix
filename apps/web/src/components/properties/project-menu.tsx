"use client";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuLink, ContextMenuTrigger } from "@niveshghar/ui/components/context-menu";
import { useState, type ReactElement } from "react";
import { toast } from "sonner";

import { useCompareAction } from "./compare-button";

function ProjectActions({ id, preview }: { id: number; preview?: () => void }) {
  const { toggle, label } = useCompareAction(id);
  const href = `/projects/${id}`;
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.origin).href);
      toast.success("Project link copied");
    } catch {
      toast.error("Could not copy the project link");
    }
  }

  return (
    <>
      {preview && <ContextMenuItem onClick={preview}>Preview project</ContextMenuItem>}
      <ContextMenuLink href={href}>View project</ContextMenuLink>
      <ContextMenuLink href={href} target="_blank" rel="noopener">Open in new tab</ContextMenuLink>
      <ContextMenuItem onClick={toggle}>{label}</ContextMenuItem>
      <ContextMenuItem onClick={copyLink}>Copy project link</ContextMenuItem>
    </>
  );
}

export function ProjectMenu({ id, preview, children }: { id: number; preview?: () => void; children: ReactElement }) {
  const [open, setOpen] = useState(false);
  return (
    <ContextMenu open={open} onOpenChange={setOpen}>
      <ContextMenuTrigger render={children} />
      <ContextMenuContent>
        {open && <ProjectActions id={id} preview={preview} />}
      </ContextMenuContent>
    </ContextMenu>
  );
}

export function MarkerMenu({ id, x, y, preview, close }: {
  id: number; x: number; y: number; preview: () => void; close: () => void;
}) {
  return (
    <ContextMenu open onOpenChange={(open) => { if (!open) close(); }}>
      <ContextMenuContent anchor={{ getBoundingClientRect: () => new DOMRect(x, y, 0, 0) }}>
        <ProjectActions id={id} preview={preview} />
      </ContextMenuContent>
    </ContextMenu>
  );
}
