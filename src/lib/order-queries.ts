import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { orders } from "@/db/schema";

/*
 * Shopper-facing order reads. Every query takes the signed-in user's id, so
 * nobody can read another shopper's order by guessing a URL.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Abandoned and unfinished checkouts aren't orders from the shopper's view. */
const PLACED_STATUSES = [
  "processing",
  "paid",
  "payment_failed",
  "refunded",
  "needs_review",
] as const;

export async function getPlacedOrders(userId: string) {
  return db.query.orders.findMany({
    where: and(
      eq(orders.userId, userId),
      inArray(orders.status, [...PLACED_STATUSES]),
    ),
    orderBy: desc(orders.createdAt),
    with: { items: true },
  });
}

export async function getOrder(userId: string, orderId: string) {
  if (!UUID.test(orderId)) return undefined;
  return db.query.orders.findFirst({
    where: and(eq(orders.id, orderId), eq(orders.userId, userId)),
    with: { items: true },
  });
}
