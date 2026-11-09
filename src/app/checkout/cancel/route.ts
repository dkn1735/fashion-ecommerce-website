import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { db } from "@/db";
import { orders } from "@/db/schema";
import { expireOrderSession } from "@/lib/orders";
import { requireUser } from "@/lib/session";
import { getStripe } from "@/lib/stripe";
import { isUuid } from "@/lib/utils";

/**
 * Stripe's back link. Ends the session so the shopper's items go back on sale
 * straight away, rather than after the session expires. The bag is unchanged.
 * A shopper who paid in another tab goes to their order, not back to the bag.
 */
export async function GET(request: NextRequest) {
  const { user } = await requireUser();

  const orderId = request.nextUrl.searchParams.get("order");
  if (!isUuid(orderId)) redirect("/cart");

  const [order] = await db
    .select({
      status: orders.status,
      sessionId: orders.stripeCheckoutSessionId,
    })
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, user.id)));

  if (!order) redirect("/cart");

  let status = order.status;
  if (status === "pending" && order.sessionId) {
    let updated;
    try {
      updated = await expireOrderSession(db, getStripe(), order.sessionId);
    } catch (error) {
      // Stripe couldn't be reached. The session expires on its own, and the
      // bag counts the shopper's own held units as theirs meanwhile, so they
      // can carry on.
      console.error(
        `Order ${orderId}: couldn't end checkout on cancel:`,
        error,
      );
      redirect("/cart");
    }
    if (updated?.status === "expired") redirect("/cart?checkout=cancelled");
    status = updated?.status ?? status;
  }

  if (status === "expired") redirect("/cart?checkout=expired");
  if (status === "pending" || status === "cancelled") redirect("/cart");
  redirect(`/account/orders/${orderId}`);
}
