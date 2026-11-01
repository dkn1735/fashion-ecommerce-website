import { cn } from "@/lib/utils";

type PriceProps = {
  /** Current price in minor units (cents). */
  amount: number;
  /** Original price in minor units; when higher than `amount` the item is shown on sale. */
  compareAt?: number;
  currency?: string;
  locale?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizes = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-2xl",
} as const;

/**
 * Price display: bold current price, struck-through original in `subtle`,
 * and the sale accent only when there is a real discount.
 */
export function Price({
  amount,
  compareAt,
  currency = "USD",
  locale = "en-US",
  size = "md",
  className,
}: PriceProps) {
  const format = (value: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency }).format(
      value / 100,
    );
  const onSale = compareAt !== undefined && compareAt > amount;
  const percentOff = onSale ? Math.round((1 - amount / compareAt) * 100) : 0;

  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-1.5", className)}>
      <span className={cn("font-bold", sizes[size], onSale && "text-sale")}>
        {format(amount)}
      </span>
      {onSale && (
        <>
          <span className="text-xs text-subtle line-through">
            <span className="sr-only">Was </span>
            {format(compareAt)}
          </span>
          <span className="text-xs font-bold text-sale">-{percentOff}%</span>
        </>
      )}
    </p>
  );
}
