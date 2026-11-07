import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { formatPrice } from "@/components/ui/price";
import type { getPlacedOrders } from "@/lib/order-queries";

import { formatDate } from "../../_components/detail-list";
import { OrderStatusBadge } from "./order-status";

type OrderListItem = Awaited<ReturnType<typeof getPlacedOrders>>[number];

const MAX_THUMBNAILS = 3;

/**
 * Shared with the visual column headings in the orders page, from `sm` up.
 * Phones stack each row instead, with a label beside every value.
 */
export const orderColumns =
  "sm:grid sm:grid-cols-[minmax(0,1fr)_8.5rem_9.5rem_5.5rem_1.25rem] sm:items-center sm:gap-4";

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="flex items-center justify-between gap-4 sm:block">
      <span className="text-muted sm:sr-only">{label}</span>
      <span>{children}</span>
    </span>
  );
}

export function OrderRow({ order }: { order: OrderListItem }) {
  const itemCount = order.items.reduce(
    (total, item) => total + item.quantity,
    0,
  );
  const hiddenLines = order.items.length - MAX_THUMBNAILS;

  return (
    <Link
      href={`/account/orders/${order.id}`}
      className={`flex flex-col gap-3 py-4 transition-colors hover:bg-surface sm:px-3 ${orderColumns}`}
    >
      <span className="flex min-w-0 items-center gap-3">
        <span aria-hidden className="flex shrink-0 gap-1">
          {order.items.slice(0, MAX_THUMBNAILS).map((item) => (
            <span
              key={item.id}
              className="relative aspect-product w-9 bg-surface"
            >
              <Image
                src={item.imageUrl}
                alt=""
                fill
                sizes="2.25rem"
                className="object-cover"
              />
            </span>
          ))}
          {hiddenLines > 0 && (
            <span className="flex aspect-product w-9 items-center justify-center bg-surface text-xs text-muted">
              +{hiddenLines}
            </span>
          )}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="font-bold">Order #{order.number}</span>
          <span className="text-muted">
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </span>
        </span>
      </span>

      <Cell label="Date">{formatDate(order.createdAt)}</Cell>
      <Cell label="Payment">
        <OrderStatusBadge
          status={order.status}
          refundedCents={order.refundedCents}
        />
      </Cell>
      <Cell label="Total">
        <span className="font-bold tabular-nums">
          {order.totalCents === null ? "—" : formatPrice(order.totalCents)}
        </span>
      </Cell>

      <span className="flex items-center justify-end gap-1 text-xs font-bold sm:block">
        <span className="sm:sr-only">View order</span>
        <ChevronRight className="size-4" strokeWidth={2} aria-hidden />
      </span>
    </Link>
  );
}
