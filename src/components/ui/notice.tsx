import type { ComponentProps, ReactNode } from "react";
import { AlertCircle, CircleCheck, Clock, Info } from "lucide-react";

import { cn } from "@/lib/utils";

const tones = {
  info: { panel: "bg-surface", icon: Info },
  success: { panel: "bg-success-soft", icon: CircleCheck },
  /** Waiting on something outside the shopper's control. */
  waiting: { panel: "bg-surface", icon: Clock },
  /** Something went wrong. Neutral on purpose: `sale` is only for prices. */
  problem: { panel: "bg-surface", icon: AlertCircle },
} as const;

export type NoticeTone = keyof typeof tones;

type NoticeProps = Omit<ComponentProps<"div">, "title"> & {
  tone?: NoticeTone;
  title?: string;
  children: ReactNode;
};

/**
 * Status panel with an icon. Pass `role="alert"` for failures the shopper just
 * caused and `role="status"` for everything else.
 */
export function Notice({
  tone = "info",
  title,
  className,
  children,
  ...props
}: NoticeProps) {
  const { panel, icon: Icon } = tones[tone];

  return (
    <div
      className={cn("flex items-start gap-2 p-3 text-sm", panel, className)}
      {...props}
    >
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          tone === "success" && "text-success",
        )}
        strokeWidth={1.75}
        aria-hidden
      />
      <div className="flex min-w-0 flex-col gap-1">
        {title && <p className="font-bold">{title}</p>}
        {children}
      </div>
    </div>
  );
}
