import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { Breadcrumb } from "@/components/layout/breadcrumb";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { BAG_HEADING_ID, priceCart } from "@/lib/cart";
import { getCartProducts, readCart } from "@/lib/cart-server";
import { checkoutNotice } from "@/lib/checkout";
import { requireUser } from "@/lib/session";

import { BestSellers } from "../_components/best-sellers";
import { CartLine } from "./_components/cart-line";
import { CartSummary } from "./_components/cart-summary";

export const metadata: Metadata = { title: "Your bag" };

/**
 * For signed-in shoppers only. Prices and stock come straight
 * from the database on every request. Rendering doesn't save anything, so
 * corrections shown here are saved by the shopper's next cart action.
 * `?checkout=` explains how the shopper came back from Stripe without paying.
 */
export default async function CartPage({ searchParams }: PageProps<"/cart">) {
  const { user } = await requireUser();

  const notice = checkoutNotice((await searchParams).checkout);

  const lines = await readCart(user.id);
  const products = await getCartProducts(
    user.id,
    lines.map((line) => line.code),
  );
  const cart = priceCart(lines, products);
  const isEmpty = cart.items.length === 0;

  return (
    <>
      <div className="container-page pb-12 md:pb-20">
        <Breadcrumb
          className="pt-4"
          items={[{ label: "Home", href: "/" }, { label: "Your bag" }]}
        />
        <h1
          id={BAG_HEADING_ID}
          tabIndex={-1}
          className="pt-6 pb-5 text-2xl tracking-tight outline-none md:pt-8 md:pb-8 md:text-4xl"
        >
          Your bag{" "}
          {!isEmpty && (
            <span className="ml-2 text-sm font-normal tracking-normal text-muted">
              {cart.itemCount} {cart.itemCount === 1 ? "item" : "items"}
            </span>
          )}
        </h1>

        {notice && (
          <Notice role="status" title={notice.title} className="mb-6">
            {notice.detail}
          </Notice>
        )}

        {cart.removedCount > 0 && (
          <Notice role="status" className="mb-6">
            {cart.removedCount === 1
              ? "An item in your bag is no longer available and was removed."
              : `${cart.removedCount} items in your bag are no longer available and were removed.`}
          </Notice>
        )}

        {isEmpty ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center md:py-16">
            <ShoppingBag
              className="size-8 text-subtle"
              strokeWidth={1.5}
              aria-hidden
            />
            <h2 className="text-xl">Your bag is empty</h2>
            <p className="max-w-xs text-muted">
              Add a few favourites and they&apos;ll be waiting here.
            </p>
            <Link
              href="/collections"
              className={buttonVariants({ className: "mt-3" })}
            >
              Start shopping
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_18rem] md:gap-12 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-16">
            <ul className="min-w-0 border-t">
              {cart.items.map((item) => (
                <CartLine
                  key={`${item.code}-${item.size}-${item.color}`}
                  item={item}
                />
              ))}
            </ul>
            <CartSummary cart={cart} />
          </div>
        )}
      </div>

      {isEmpty && (
        <div className="border-t">
          <BestSellers />
        </div>
      )}
    </>
  );
}
