import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { orderItems } from "@/db/schema";
import { readCart, writeCart } from "@/lib/cart-server";
import { subtractOrderFromCart } from "@/lib/checkout";
import { claimCartClear, syncOrderFromSession } from "@/lib/orders";
import { getStripe } from "@/lib/stripe";

/**
 * Brings an order up to date with Stripe for the shopper who came back from
 * paying, and takes the ordered lines out of their bag once. The caller must
 * have checked that the order is theirs. Throws if Stripe can't be reached.
 */
export async function confirmOrderPayment(
  userId: string,
  orderId: string,
  sessionId: string,
) {
  const synced = await syncOrderFromSession(db, getStripe(), sessionId);
  const status = synced?.status;

  if (
    (status === "paid" || status === "processing") &&
    (await claimCartClear(db, orderId))
  ) {
    const items = await db
      .select({
        code: orderItems.productCode,
        size: orderItems.size,
        color: orderItems.color,
        quantity: orderItems.quantity,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    await writeCart(
      userId,
      subtractOrderFromCart(await readCart(userId), items),
    );
  }

  return status;
}
