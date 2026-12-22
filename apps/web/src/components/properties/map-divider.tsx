"use client";

import { ResizableHandle, ResizablePanel, ResizablePanelGroup, usePanelRef } from "@niveshghar/ui/components/resizable";
import type { ReactNode } from "react";

export default function MapSplit({ left, right, children, width, onWidth }: {
  left?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  width: number;
  onWidth: (value: number) => void;
}) {
  const leftPanel = usePanelRef();
  const rightPanel = usePanelRef();
  const both = !!left && !!right;
  const defaultWidth = both ? 30 : 42;
  const handleClass = "w-2 bg-muted hover:bg-accent [&>div]:h-12 [&>div]:bg-muted-foreground/50";
  const hint = "Drag or use arrow keys to resize. Double-click to reset.";

  return (
    <div className="min-w-0 flex-1">
      <ResizablePanelGroup orientation="horizontal"
        onLayoutChanged={(layout, meta) => {
          const size = layout.right ?? layout.left;
          if (meta.isUserInteraction && !both && size) onWidth(Math.round(size));
        }}
      >
        {left && (
          <ResizablePanel id="left" panelRef={leftPanel} defaultSize={both ? "30%" : `${width}%`}
            minSize="18rem" maxSize="65%" className="overflow-hidden">
            {left}
          </ResizablePanel>
        )}
        {left && <ResizableHandle withHandle disableDoubleClick className={handleClass}
          aria-label="Resize left sidebar" title={hint}
          onDoubleClick={() => { leftPanel.current?.resize(`${defaultWidth}%`); if (!both) onWidth(defaultWidth); }} />}
        <ResizablePanel id="map" minSize={both ? "18rem" : "35%"} className="flex">
          {children}
        </ResizablePanel>
        {right && <ResizableHandle withHandle disableDoubleClick className={handleClass}
          aria-label="Resize results" title={hint}
          onDoubleClick={() => { rightPanel.current?.resize(`${defaultWidth}%`); if (!both) onWidth(defaultWidth); }} />}
        {right && (
          <ResizablePanel id="right" panelRef={rightPanel} defaultSize={both ? "30%" : `${width}%`}
            minSize="18rem" maxSize="65%" className="overflow-hidden">
            {right}
          </ResizablePanel>
        )}
      </ResizablePanelGroup>
    </div>
  );
}
