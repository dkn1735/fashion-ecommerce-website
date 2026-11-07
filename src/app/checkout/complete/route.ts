import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { db } from "@/db";
import { orders } from "@/db/schema";
import { confirmOrderPayment } from "@/lib/order-confirmation";
import type { OrderStatus } from "@/lib/order-status";
import { requireUser } from "@/lib/session";

/**
 * Stripe sends shoppers here after paying.
 *
 * Reaching this URL proves nothing. `session_id` only finds the order, which
 * must be the shopper's own, and the sync reads the real outcome from Stripe.
 * The webhook does the same work, so this page is never required for an order
 * to complete: it just saves the shopper from waiting for the webhook. If
 * Stripe can't be reached, the shopper may well have paid, so they still go to
 * the confirmation page, which keeps checking.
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

  let status: OrderStatus | undefined;
  try {
    status = await confirmOrderPayment(user.id, order.id, sessionId);
  } catch (error) {
    console.error(`Order ${order.id}: couldn't confirm on return:`, error);
  }

  if (status === "pending") redirect("/cart?checkout=unfinished");
  if (status === "expired") redirect("/cart?checkout=expired");

  redirect(`/checkout/confirmation/${order.id}`);
}
