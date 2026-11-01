import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const variants = {
  /** Solid ink fill — the one main action per view (Add to bag, Checkout). */
  primary:
    "border-ink bg-ink text-white hover:border-ink-hover hover:bg-ink-hover",
  /** Ink outline that inverts on hover — secondary actions. */
  secondary: "border-ink bg-white text-ink hover:bg-ink hover:text-white",
  /** Hairline border — filters, size pickers, low-emphasis actions. */
  outline: "border-line-strong bg-white text-ink hover:border-ink",
  /** No chrome — toolbar and icon actions. */
  ghost: "border-transparent bg-transparent text-ink hover:bg-surface",
  /** Promo-only call to action (claim coupon, shop the sale). */
  sale: "border-sale bg-sale text-white hover:opacity-90",
} as const;

const sizes = {
  sm: "h-8 min-w-20 px-3 text-xs",
  md: "h-10 min-w-28 px-5 text-sm",
  lg: "h-11 min-w-36 px-6 text-base",
  xl: "h-13 min-w-40 px-8 text-lg",
  icon: "size-10 p-0",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

type VariantOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
};

/**
 * Button class names, so links (`next/link`) can look like buttons:
 * `<Link className={buttonVariants({ variant: "secondary" })} />`
 */
export function buttonVariants({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: VariantOptions = {}) {
  return cn(
    // Square corners, 1px border, bold label, no wrapping.
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-none border font-bold whitespace-nowrap transition-colors select-none",
    "disabled:pointer-events-none disabled:border-line disabled:bg-surface disabled:text-disabled aria-disabled:pointer-events-none aria-disabled:border-line aria-disabled:bg-surface aria-disabled:text-disabled",
    "[&_svg]:size-4 [&_svg]:shrink-0",
    variants[variant],
    sizes[size],
    fullWidth && "w-full",
    className,
  );
}

type ButtonProps = ComponentProps<"button"> & Omit<VariantOptions, "className">;

export function Button({
  variant,
  size,
  fullWidth,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonVariants({ variant, size, fullWidth, className })}
      {...props}
    />
  );
}
