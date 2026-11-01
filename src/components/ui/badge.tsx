import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const tones = {
  neutral: "bg-surface text-ink",
  ink: "bg-ink text-white",
  sale: "bg-sale text-white",
  "sale-soft": "bg-sale-soft text-sale",
  success: "bg-success-soft text-success",
} as const;

type BadgeProps = ComponentProps<"span"> & { tone?: keyof typeof tones };

/** Small uppercase tag for image overlays and product meta (New, -20%, Low stock). */
export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-xs px-1.5 text-label",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
