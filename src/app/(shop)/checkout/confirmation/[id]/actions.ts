"use server";

import { confirmOrderPayment } from "@/lib/order-confirmation";
import { getOrder } from "@/lib/order-queries";
import type { OrderStatus } from "@/lib/order-status";
import { requireUser } from "@/lib/session";

/**
 * The order's current status for the confirmation page. The input is untrusted:
 * it only finds an order, which must be the shopper's own, and the status comes
 * from Stripe through the usual sync. This keeps the page and the bag right
 * even if the webhook hasn't arrived.
 */
export async function refreshOrderStatus(
  orderId: unknown,
): Promise<OrderStatus | undefined> {
  const { user } = await requireUser();
  if (typeof orderId !== "string") return undefined;

  const order = await getOrder(user.id, orderId);
  if (!order) return undefined;

  const sessionId = order.stripeCheckoutSessionId;
  if (!sessionId) return order.status;

  try {
    return (
      (await confirmOrderPayment(user.id, order.id, sessionId)) ?? order.status
    );
  } catch (error) {
    console.error(`Order ${order.id}: couldn't refresh payment:`, error);
    return order.status;
  }
}
