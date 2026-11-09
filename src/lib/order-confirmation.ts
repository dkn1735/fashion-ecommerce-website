import "server-only";

import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { removeOrderFromCart } from "@/lib/cart-server";
import { syncOrderFromSession } from "@/lib/orders";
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
    (await removeOrderFromCart(userId, orderId))
  ) {
    revalidatePath("/cart");
  }

  return status;
}
