import { getStockState, type Product } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/** One-line availability: green dot in stock, ink when low, grey when sold out. */
export function StockStatus({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  const state = getStockState(product);
  const copy = {
    "in-stock": { dot: "bg-success", text: "In stock, ready to ship" },
    "low-stock": {
      dot: "bg-ink",
      text: `Low stock: only ${product.stock} left`,
    },
    "sold-out": { dot: "bg-disabled", text: "Sold out" },
  }[state];

  return (
    <p
      className={cn(
        "flex items-center gap-2 text-sm",
        state === "low-stock" && "font-bold",
        state === "sold-out" && "text-muted",
        className,
      )}
    >
      <span
        className={cn("size-2 shrink-0 rounded-full", copy.dot)}
        aria-hidden
      />
      {copy.text}
    </p>
  );
}
