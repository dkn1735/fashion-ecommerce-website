import Link from "next/link";
import { RotateCcw, Truck } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { siteConfig } from "@/config/site";
import type { CartView } from "@/lib/cart";

export function CartSummary({ cart }: { cart: CartView }) {
  const soldOut = cart.items.filter(
    (item) => item.status === "sold-out",
  ).length;

  return (
    <aside
      aria-labelledby="summary-heading"
      className="flex flex-col gap-5 bg-surface p-5 md:sticky md:top-[calc(var(--header-height)+1.5rem)] md:self-start"
    >
      <h2 id="summary-heading" className="text-lg">
        Summary
      </h2>

      <dl className="flex flex-col gap-2 text-sm">
        <div className="flex items-baseline justify-between gap-4">
          <dt>
            Subtotal ({cart.itemCount} {cart.itemCount === 1 ? "item" : "items"}
            )
          </dt>
          <dd>
            <Price amount={cart.subtotal} />
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 text-muted">
          <dt>Delivery</dt>
          <dd>Calculated at checkout</dd>
        </div>
      </dl>

      {soldOut > 0 && (
        <p className="text-xs font-bold">
          {soldOut === 1
            ? "1 sold-out item isn't included."
            : `${soldOut} sold-out items aren't included.`}
        </p>
      )}

      <Link
        href="/collections"
        className={buttonVariants({ variant: "secondary", fullWidth: true })}
      >
        Continue shopping
      </Link>

      <ul className="flex flex-col gap-2 text-xs text-muted">
        <li className="flex items-center gap-2">
          <Truck className="size-4" strokeWidth={1.75} aria-hidden />
          {siteConfig.service.shipping}
        </li>
        <li className="flex items-center gap-2">
          <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden />
          {siteConfig.service.returns}
        </li>
      </ul>
    </aside>
  );
}
