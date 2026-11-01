import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type Detail = { label: string; value: ReactNode };

/**
 * Label/value rows divided by hairlines. Stacks on phones, two columns
 * from `sm` up.
 */
export function DetailList({
  items,
  className,
}: {
  items: Detail[];
  className?: string;
}) {
  return (
    <dl className={cn("divide-y border-y", className)}>
      {items.map((item) => (
        <div
          key={item.label}
          className="grid gap-1 py-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6"
        >
          <dt className="text-muted">{item.label}</dt>
          <dd className="break-words">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** "November 2, 2026" — store locale, matching `Price`. */
export function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(
    new Date(date),
  );
}
