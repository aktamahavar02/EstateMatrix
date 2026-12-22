import type { ReactNode } from "react";

/** Balance variable-height cards without splitting a card across columns. */
export function DetailColumns({ children }: { children: ReactNode }) {
  return (
    <div className="min-w-0 gap-4 empty:hidden lg:col-span-2 lg:columns-2 lg:has-[>div:only-child]:columns-1 [&>*]:mb-4 [&>*]:break-inside-avoid [&>*:last-child]:mb-0">
      {children}
    </div>
  );
}
