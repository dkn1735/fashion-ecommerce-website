"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";

import { Button } from "@/components/ui/button";

type FilterDrawerProps = {
  /** Number of active filters, shown on the trigger. */
  activeCount: number;
  /** Results for the current filters, shown on the close button. */
  resultCount: number;
  /** Server-rendered "Clear all" link, if any filters are active. */
  clearAction?: ReactNode;
  children: ReactNode;
};

/**
 * Side panel holding the filter groups. The groups are plain links rendered on
 * the server, so the panel stays open while shoppers toggle several filters
 * and the grid behind it updates.
 */
export function FilterDrawer({
  activeCount,
  resultCount,
  clearAction,
  children,
}: FilterDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    // Stop the page scrolling behind the panel.
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="-ml-3 min-w-0 gap-2 text-sm hover:bg-transparent hover:underline"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal strokeWidth={1.75} aria-hidden />
        <span>
          Filter<span className="sm:hidden"> &amp; sort</span>
        </span>
        {activeCount > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-ink text-2xs text-white tabular-nums">
            <span className="sr-only">, </span>
            {activeCount}
            <span className="sr-only"> active</span>
          </span>
        )}
      </Button>

      <dialog
        ref={dialogRef}
        aria-labelledby="filter-heading"
        onClose={() => setOpen(false)}
        // Clicking the backdrop (the dialog element itself) closes the panel.
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none bg-background p-0 text-foreground backdrop:bg-black/40 sm:max-w-sm"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-14 shrink-0 items-center justify-between border-b px-5">
            <h2 id="filter-heading" className="text-base">
              Filter<span className="sm:hidden"> &amp; sort</span>
            </h2>
            <Button
              variant="ghost"
              size="icon"
              className="-mr-3"
              aria-label="Close filters"
              onClick={() => setOpen(false)}
            >
              <X strokeWidth={1.75} />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain px-5">
            {children}
          </div>

          <div className="flex shrink-0 items-center gap-3 border-t px-5 py-4">
            {clearAction}
            <Button size="lg" className="flex-1" onClick={() => setOpen(false)}>
              Show {resultCount} {resultCount === 1 ? "item" : "items"}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
