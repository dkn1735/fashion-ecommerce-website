import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { readCart, writeCart } from "@/lib/cart-server";
import { subtractOrderFromCart } from "@/lib/checkout";
import { claimCartClear, syncOrderFromSession } from "@/lib/orders";
import { requireUser } from "@/lib/session";
import { getStripe } from "@/lib/stripe";

/**
 * Stripe sends shoppers here after paying.
 *
 * Reaching this URL proves nothing. `session_id` only finds the order, which
 * must be the shopper's own, and the sync reads the real outcome from Stripe.
 * The webhook does the same work, so this page is never required for an order
 * to complete: it just saves the shopper from waiting for the webhook.
 */
export async function GET(request: NextRequest) {
  const { user } = await requireUser();

  const sessionId = request.nextUrl.searchParams.get("session_id");
  if (!sessionId) return new Response(null, { status: 404 });

  const [order] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        eq(orders.stripeCheckoutSessionId, sessionId),
        eq(orders.userId, user.id),
      ),
    );
  if (!order) return new Response(null, { status: 404 });

  const synced = await syncOrderFromSession(db, getStripe(), sessionId);
  const status = synced?.status;

  if (status === "pending") redirect("/cart?checkout=unfinished");
  if (status === "expired") redirect("/cart?checkout=expired");

  if (
    (status === "paid" || status === "processing") &&
    (await claimCartClear(db, order.id))
  ) {
    const items = await db
      .select({
        code: orderItems.productCode,
        size: orderItems.size,
        color: orderItems.color,
        quantity: orderItems.quantity,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    await writeCart(
      user.id,
      subtractOrderFromCart(await readCart(user.id), items),
    );
  }

  redirect(`/account/orders/${order.id}`);
}
