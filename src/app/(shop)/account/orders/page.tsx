import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { getPlacedOrders } from "@/lib/order-queries";
import { requireUser } from "@/lib/session";

import { formatDate } from "../_components/detail-list";
import { OrderStatusBadge } from "./_components/order-status";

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
        <ul className="divide-y border-y">
          {orders.map((order) => {
            const itemCount = order.items.reduce(
              (total, item) => total + item.quantity,
              0,
            );
            return (
              <li key={order.id}>
                <Link
                  href={`/account/orders/${order.id}`}
                  className="flex flex-col gap-2 py-4 transition-colors hover:bg-surface sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-3"
                >
                  <span className="flex flex-col gap-1">
                    <span className="font-bold">Order #{order.number}</span>
                    <span className="text-muted">
                      {formatDate(order.createdAt)} · {itemCount}{" "}
                      {itemCount === 1 ? "item" : "items"}
                    </span>
                  </span>
                  <span className="flex items-center gap-4">
                    <OrderStatusBadge status={order.status} />
                    <Price amount={order.totalCents ?? order.subtotalCents} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
