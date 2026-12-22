"use client";
import { ContextMenu as Menu } from "@base-ui/react/context-menu";

export const ContextMenu = Menu.Root;
export const ContextMenuTrigger = Menu.Trigger;

export function ContextMenuContent({ children, anchor }: Pick<Menu.Positioner.Props, "children" | "anchor">) {
  return (
    <Menu.Portal>
      <Menu.Positioner anchor={anchor} sideOffset={4} className="isolate z-[1200] outline-none">
        <Menu.Popup data-slot="context-menu-content" className="min-w-44 border bg-popover p-1 text-popover-foreground shadow-md outline-none">
          {children}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  );
}

const itemClass = "flex cursor-default items-center gap-2 px-2 py-1.5 text-sm outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground max-md:min-h-11";

export function ContextMenuItem(props: Menu.Item.Props) {
  return <Menu.Item className={itemClass} {...props} />;
}

export function ContextMenuLink(props: Menu.LinkItem.Props) {
  return <Menu.LinkItem className={itemClass} {...props} />;
}
