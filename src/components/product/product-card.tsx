import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import { getStockState, type Product } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Matches `grid-products` columns: 2 → 3 → 4 → 5 → 6. */
export const PRODUCT_GRID_SIZES =
  "(min-width: 1800px) 16vw, (min-width: 1440px) 20vw, (min-width: 992px) 25vw, (min-width: 768px) 33vw, 50vw";

const MAX_SWATCHES = 4;

type ProductCardProps = {
  product: Product;
  sizes?: string;
  /** Position in a ranked list; replaces the product badge. */
  rank?: number;
  /** Preload the image (first row of a listing, where it is the LCP). */
  preload?: boolean;
  className?: string;
};

export function ProductCard({
  product,
  sizes = PRODUCT_GRID_SIZES,
  rank,
  preload = false,
  className,
}: ProductCardProps) {
  const swatches = product.colors.slice(0, MAX_SWATCHES);
  const extraColors = product.colors.length - swatches.length;
  // Availability outranks merchandising badges.
  const badge =
    {
      "sold-out": "Sold out",
      "low-stock": "Low stock",
      "in-stock": undefined,
    }[getStockState(product)] ?? product.badge;

  return (
    <article className={cn("group relative flex flex-col gap-2.5", className)}>
      <div className="relative aspect-product overflow-hidden rounded-xs bg-surface">
        <Image
          src={product.image.src}
          alt={product.image.alt}
          fill
          sizes={sizes}
          preload={preload}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        {/* One badge at most; the sale state is already carried by the price. */}
        {rank !== undefined ? (
          <span className="absolute top-0 left-0 flex size-8 items-center justify-center bg-ink text-xs font-bold text-white tabular-nums">
            <span className="sr-only">Rank </span>
            {rank}
          </span>
        ) : (
          badge && (
            <Badge
              tone={badge === "New" ? "ink" : "neutral"}
              className={cn(
                "absolute top-2 left-2",
                // White, not surface grey: stays legible on light photos.
                badge !== "New" && "bg-white",
              )}
            >
              {badge}
            </Badge>
          )
        )}
      </div>

      <div className="flex flex-col gap-1">
        {/* Single line so prices align across a row. */}
        <h3 className="truncate text-sm font-normal" title={product.name}>
          {/* Stretched link: the whole card is clickable. */}
          <Link
            href={`/products/${product.slug}`}
            className="underline-offset-2 group-hover:underline after:absolute after:inset-0"
          >
            {product.name}
          </Link>
        </h3>
        <Price amount={product.price} compareAt={product.compareAt} size="sm" />
        {product.colors.length > 1 && (
          <div className="mt-1 flex items-center gap-1.5">
            <ul
              className="flex gap-1.5"
              aria-label={`${product.colors.length} colours`}
            >
              {swatches.map((color) => (
                <li
                  key={color.name}
                  title={color.name}
                  className="size-3 rounded-full ring-1 ring-line-strong ring-offset-1"
                  style={{ backgroundColor: color.hex }}
                >
                  <span className="sr-only">{color.name}</span>
                </li>
              ))}
            </ul>
            {extraColors > 0 && (
              <span className="text-xs text-subtle">+{extraColors}</span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
