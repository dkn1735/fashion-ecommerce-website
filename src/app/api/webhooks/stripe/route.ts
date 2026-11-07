import { db } from "@/db";
import {
  applyRefund,
  isEventApplied,
  recordEvent,
  syncOrderFromSession,
} from "@/lib/orders";
import { getStripe } from "@/lib/stripe";

/*
 * Stripe's thin events carry no order data. Each one is only a signal to read
 * the current object from Stripe's API, so the order events arrive in doesn't
 * matter. Anything that throws returns a 500 and Stripe delivers it again.
 */

const SESSION_EVENTS = new Set([
  "v1.checkout.session.completed",
  "v1.checkout.session.async_payment_succeeded",
  "v1.checkout.session.async_payment_failed",
  "v1.checkout.session.expired",
]);

const REFUND_EVENT = "v1.charge.refunded";

export async function POST(request: Request) {
  // The signature covers the exact bytes, so this must stay the raw body.
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secret) {
    console.error("STRIPE_WEBHOOK_SECRET is not set.");
    return new Response(null, { status: 500 });
  }
  if (!signature) return new Response(null, { status: 400 });

  const stripe = getStripe();

  let notification;
  try {
    notification = stripe.parseEventNotification(body, signature, secret);
  } catch {
    return new Response(null, { status: 400 });
  }

  const { id, type } = notification;
  const related =
    "related_object" in notification ? notification.related_object : undefined;
  const relatedId =
    related && "id" in related ? (related.id as string) : undefined;
  const event = { id, type };

  try {
    if (!relatedId || (await isEventApplied(db, id))) {
      return new Response(null, { status: 200 });
    }

    if (SESSION_EVENTS.has(type)) {
      await syncOrderFromSession(db, stripe, relatedId, event);
    } else if (type === REFUND_EVENT) {
      await applyRefund(db, stripe, relatedId, event);
    } else {
      await recordEvent(db, event);
    }
  } catch (error) {
    console.error(`Stripe event ${id} (${type}) failed:`, error);
    return new Response(null, { status: 500 });
  }

  return new Response(null, { status: 200 });
}
