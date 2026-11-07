import type { ReactNode } from "react";
import Link from "next/link";
import { RotateCcw, Truck } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { formatPrice, Price } from "@/components/ui/price";
import { siteConfig } from "@/config/site";
import type { CartView } from "@/lib/cart";
import { AUTOMATIC_TAX_ENABLED, checkoutEstimate } from "@/lib/checkout";
import { cn } from "@/lib/utils";

import { CheckoutButton } from "./checkout-button";

function Row({
  label,
  total = false,
  children,
}: {
  label: string;
  total?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-4",
        total && "mt-1 border-t border-line-strong pt-3 font-bold",
      )}
    >
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function CartSummary({ cart }: { cart: CartView }) {
  const available = cart.items.filter((item) => item.quantity > 0);
  const soldOut = cart.items.length - available.length;
  const estimate = checkoutEstimate(cart.subtotal);
  const itemLabel = cart.itemCount === 1 ? "item" : "items";

  return (
    <aside
      aria-labelledby="summary-heading"
      className="flex flex-col gap-5 bg-surface p-5 md:sticky md:top-[calc(var(--header-height)+1.5rem)] md:self-start"
    >
      <h2 id="summary-heading" className="text-lg">
        Summary
      </h2>

      {available.length > 0 && (
        <Disclosure
          label={`${cart.itemCount} ${itemLabel} in this order`}
          defaultOpen={available.length <= 3}
          className="border-y border-line-strong"
        >
          <ul className="flex flex-col gap-3 text-xs">
            {available.map((item) => (
              <li
                key={`${item.code}-${item.size}-${item.color}`}
                className="flex items-baseline justify-between gap-4"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-bold break-words">{item.name}</span>
                  <span className="text-muted">
                    {[item.color, item.size].filter(Boolean).join(" / ")} · Qty{" "}
                    {item.quantity}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums">
                  {formatPrice(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>
        </Disclosure>
      )}

      <dl className="flex flex-col gap-2 text-sm">
        <Row label="Subtotal">
          <Price amount={cart.subtotal} />
        </Row>
        {available.length > 0 && (
          <>
            <Row label="Standard delivery">
              {estimate.standardDelivery === 0 ? (
                <span className="font-bold">Free</span>
              ) : (
                <Price amount={estimate.standardDelivery} />
              )}
            </Row>
            <Row label="Estimated total" total>
              <Price amount={estimate.total} size="lg" />
            </Row>
          </>
        )}
      </dl>

      {available.length > 0 && (
        <div className="flex flex-col gap-1 text-xs text-muted">
          {estimate.toFreeDelivery > 0 && (
            <p>
              Add {formatPrice(estimate.toFreeDelivery)} more for free standard
              delivery.
            </p>
          )}
          <p>
            Express delivery ({formatPrice(estimate.expressDelivery)}) is
            available at payment.
            {AUTOMATIC_TAX_ENABLED && " Any tax is added at payment."}
          </p>
        </div>
      )}

      {soldOut > 0 && (
        <p className="text-xs font-bold">
          {soldOut === 1
            ? "Remove the sold-out item to check out."
            : `Remove the ${soldOut} sold-out items to check out.`}
        </p>
      )}

      <CheckoutButton disabled={soldOut > 0} />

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
