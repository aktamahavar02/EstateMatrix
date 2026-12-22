"use client";

import { ResizableHandle, ResizablePanel, ResizablePanelGroup, usePanelRef } from "@niveshghar/ui/components/resizable";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

export default function MapSplit({ sidebar, children, hidden, width, onWidth }: {
  sidebar: ReactNode;
  children: ReactNode;
  hidden: boolean;
  width: number;
  onWidth: (value: number) => void;
}) {
  const panel = usePanelRef();
  const container = useRef<HTMLDivElement>(null);
  const [pixels, setPixels] = useState(0);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setPixels(entry.contentRect.width);
    });
    observer.observe(container.current!);
    return () => observer.disconnect();
  }, []);

  // Only change the visual split when hiding the sidebar. Preserve the panel sizes for restore.
  return (
    <div className="min-w-0 flex-1" ref={container}>
      <ResizablePanelGroup orientation="horizontal"
        className={hidden ? "[&>#results]:grow-0! [&>#map]:grow!" : undefined}
        onLayoutChanged={(layout, meta) => {
          if (meta.isUserInteraction && !hidden && layout.results) onWidth(Math.round(layout.results));
        }}
      >
        <ResizablePanel id="results" panelRef={panel} defaultSize={`${width}%`}
          minSize={pixels && pixels < 1152 ? "18rem" : "25%"}
          maxSize="65%" className="overflow-hidden">
          {sidebar}
        </ResizablePanel>
        <ResizableHandle withHandle disabled={hidden} disableDoubleClick
          className={hidden ? "hidden" : "w-2 bg-muted hover:bg-accent [&>div]:h-12 [&>div]:bg-muted-foreground/50"}
          aria-label="Resize project sidebar" title="Drag or use arrow keys to resize. Double-click to reset."
          onDoubleClick={() => { panel.current?.resize("42%"); onWidth(42); }} />
        <ResizablePanel id="map" minSize={pixels && pixels < 620 ? "40%" : "19rem"} className="flex">
          {children}
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
