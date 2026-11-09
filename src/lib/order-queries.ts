import "server-only";

import { cache } from "react";
import { and, asc, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { isUuid } from "@/lib/utils";

/*
 * Shopper-facing order reads. Every query takes the signed-in user's id, so
 * nobody can read another shopper's order by guessing a URL.
 */

/** Abandoned and unfinished checkouts aren't orders from the shopper's view. */
const PLACED_STATUSES = [
  "processing",
  "paid",
  "payment_failed",
  "refunded",
  "needs_review",
] as const;

/** Only what the order list shows, not addresses or Stripe ids. */
export async function getPlacedOrders(userId: string) {
  return db.query.orders.findMany({
    columns: {
      id: true,
      number: true,
      status: true,
      createdAt: true,
      totalCents: true,
      refundedCents: true,
    },
    where: and(
      eq(orders.userId, userId),
      inArray(orders.status, [...PLACED_STATUSES]),
    ),
    orderBy: desc(orders.createdAt),
    with: {
      items: {
        columns: { id: true, imageUrl: true, quantity: true },
        orderBy: asc(orderItems.id),
      },
    },
  });
}

export type Order = NonNullable<Awaited<ReturnType<typeof getOrder>>>;

export async function getOrder(userId: string, orderId: string) {
  if (!isUuid(orderId)) return undefined;
  return db.query.orders.findFirst({
    where: and(eq(orders.id, orderId), eq(orders.userId, userId)),
    with: { items: true },
  });
}

/**
 * `getOrder()` cached per request, for an order page and its
 * `generateMetadata`, which both need the order. Server Actions call
 * `getOrder()` itself, so they always read the current status.
 */
export const getOrderForPage = cache(getOrder);
