import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { getPlacedOrders } from "@/lib/order-queries";
import { requireUser } from "@/lib/session";

import { orderColumns, OrderRow } from "./_components/order-row";

export const metadata: Metadata = {
  title: "Orders",
  robots: { index: false },
};

export default async function OrdersPage() {
  const { user } = await requireUser();
  const orders = await getPlacedOrders(user.id);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h2 className="text-xl tracking-tight md:text-2xl">Orders</h2>
        <p className="text-muted">Everything you&apos;ve ordered from us.</p>
      </header>

      {orders.length === 0 ? (
        <div className="flex flex-col items-start gap-4 border p-5 md:p-6">
          <p className="text-muted">You haven&apos;t placed an order yet.</p>
          <Link href="/collections" className={buttonVariants()}>
            Start shopping
          </Link>
        </div>
      ) : (
        <div>
          {/* Screen readers get each row's own labels instead. */}
          <div
            aria-hidden
            className={`hidden pb-2 text-label text-subtle sm:px-3 ${orderColumns}`}
          >
            <span>Order</span>
            <span>Date</span>
            <span>Payment</span>
            <span>Total</span>
          </div>
          <ul className="divide-y border-y">
            {orders.map((order) => (
              <li key={order.id}>
                <OrderRow order={order} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
