import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

type DisclosureProps = {
  label: string;
  defaultOpen?: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * Collapsible section with a bold label row and a hairline divider
 * (filter groups, product details). Native <details>, so no client JS.
 */
export function Disclosure({
  label,
  defaultOpen = false,
  className,
  children,
}: DisclosureProps) {
  return (
    <details
      open={defaultOpen}
      className={cn("group/disclosure border-b py-1", className)}
    >
      <summary className="flex h-12 cursor-pointer list-none items-center justify-between font-bold [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown
          className="size-4 transition-transform group-open/disclosure:rotate-180"
          strokeWidth={1.75}
          aria-hidden
        />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}
