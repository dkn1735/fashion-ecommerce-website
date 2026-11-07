import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { formatPrice, Price } from "@/components/ui/price";
import { cartStockNote, type CartItem } from "@/lib/cart";
import { cn } from "@/lib/utils";

import { QuantityControl } from "./quantity-control";

export function CartLine({ item }: { item: CartItem }) {
  const href = `/products/${item.slug}`;
  const soldOut = item.status === "sold-out";
  const stockNote = cartStockNote(item);

  return (
    <li className="grid grid-cols-[6rem_minmax(0,1fr)] gap-4 border-b py-5 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-6">
      {/* Decorative duplicate of the name link, so one stop for keyboards. */}
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden
        className="relative block aspect-product self-start overflow-hidden rounded-xs bg-surface"
      >
        <Image
          src={item.image.src}
          alt=""
          fill
          loading="eager"
          sizes="(min-width: 768px) 128px, 96px"
          className={cn("object-cover", soldOut && "opacity-50")}
        />
        {soldOut && (
          <Badge className="absolute top-1.5 left-1.5 bg-white">Sold out</Badge>
        )}
      </Link>

      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <h2 className="text-sm">
              <Link href={href} className="link">
                {item.name}
              </Link>
            </h2>
            <p className="mt-1 text-xs text-muted">
              {item.color && `${item.color} / `}
              {item.size}
            </p>
          </div>

          {!soldOut && (
            <div className="flex flex-col gap-0.5 sm:shrink-0 sm:items-end">
              <Price
                amount={item.lineTotal}
                compareAt={item.compareAt && item.compareAt * item.quantity}
                size="sm"
                className="sm:justify-end"
              />
              {item.quantity > 1 && (
                <p className="text-xs text-subtle">
                  {formatPrice(item.unitPrice)} each
                </p>
              )}
            </div>
          )}
        </div>

        {stockNote && (
          <p className="flex items-center gap-2 text-xs font-bold">
            <span className="size-2 shrink-0 rounded-full bg-ink" aria-hidden />
            {stockNote}
          </p>
        )}
        {soldOut && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className="flex items-center gap-2 font-bold">
              <span
                className="size-2 shrink-0 rounded-full bg-disabled"
                aria-hidden
              />
              Not included in your subtotal
            </span>
            <Link
              href={href}
              className="text-muted underline underline-offset-2"
            >
              Choose another size
            </Link>
          </p>
        )}

        <div className="mt-auto">
          <QuantityControl
            item={{ code: item.code, size: item.size, color: item.color }}
            name={item.name}
            quantity={item.quantity}
            limit={item.limit}
            soldOut={soldOut}
          />
        </div>
      </div>
    </li>
  );
}
