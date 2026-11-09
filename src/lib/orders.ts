/**
 * Orders and stock movements. Functions take `db` and `stripe` as arguments
 * because scripts can't load the `server-only` clients.
 *
 * Two rules hold throughout:
 * - No Stripe call happens inside a transaction. The pool has 3 connections,
 *   shared with auth, and a slow network call would hold one of them.
 * - `syncOrderFromSession` is the only way an order learns about a payment.
 */

import { and, eq, inArray, sql } from "drizzle-orm";
import Stripe from "stripe";

import type { Database } from "@/db/client";
import {
  orderItems,
  orders,
  products,
  productStock,
  stripeEvents,
  type ShippingAddress,
} from "@/db/schema";
import type { CartItem } from "@/lib/cart";
import {
  buildCheckoutSession,
  CHECKOUT_HOLD_MINUTES,
  shippingMethodFor,
  stockDemand,
} from "@/lib/checkout";
import {
  nextOrderState,
  nextRefundState,
  type SessionSnapshot,
} from "@/lib/order-status";
import { isUuid } from "@/lib/utils";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export type StripeEventRef = { id: string; type: string };

class OutOfStock extends Error {}

/** Records an event. False means it was already applied. */
async function claimEvent(tx: Transaction, event: StripeEventRef | undefined) {
  if (!event) return true;
  const inserted = await tx
    .insert(stripeEvents)
    .values(event)
    .onConflictDoNothing()
    .returning({ id: stripeEvents.id });
  return inserted.length > 0;
}

export async function isEventApplied(db: Database, eventId: string) {
  const [row] = await db
    .select({ id: stripeEvents.id })
    .from(stripeEvents)
    .where(eq(stripeEvents.id, eventId));
  return row !== undefined;
}

export async function recordEvent(db: Database, event: StripeEventRef) {
  await db.insert(stripeEvents).values(event).onConflictDoNothing();
}

function isUniqueViolation(error: unknown): boolean {
  const { code, cause } = error as { code?: string; cause?: unknown };
  if (code === "23505") return true;
  return cause ? isUniqueViolation(cause) : false;
}

async function lockOrder(tx: Transaction, orderId: string) {
  const [order] = await tx
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .for("update");
  return order;
}

async function moveStock(
  tx: Transaction,
  demand: { code: string; size: string; quantity: number },
  change: number,
) {
  const product = tx
    .select({ id: products.id })
    .from(products)
    .where(eq(products.code, demand.code));

  return tx
    .update(productStock)
    .set({ quantity: sql`${productStock.quantity} + ${change}` })
    .where(
      and(
        inArray(productStock.productId, product),
        eq(productStock.size, demand.size),
        // The database guarantees stock can't be oversold. Earlier checks
        // can be out of date by the time this runs.
        change < 0 ? sql`${productStock.quantity} >= ${-change}` : undefined,
      ),
    )
    .returning({ size: productStock.size });
}

/** Puts an order's units back on sale. Callers hold the order's row lock. */
async function releaseStock(tx: Transaction, orderId: string) {
  const items = await tx
    .select({
      code: orderItems.productCode,
      size: orderItems.size,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  for (const demand of stockDemand(items)) {
    // A product deleted since the purchase simply matches no row.
    await moveStock(tx, demand, demand.quantity);
  }
}

export type ReserveResult =
  | { ok: true; orderId: string; items: CheckoutItem[]; expiresAt: Date }
  | { ok: false; reason: "out-of-stock" | "in-progress" };

type CheckoutItem = Parameters<typeof buildCheckoutSession>[0]["items"][number];

/** Creates a pending order and takes its stock, or does neither. */
export async function reserveOrder(
  db: Database,
  { userId, items }: { userId: string; items: CartItem[] },
): Promise<ReserveResult> {
  const expiresAt = new Date(Date.now() + CHECKOUT_HOLD_MINUTES * 60_000);
  const snapshot: CheckoutItem[] = items.map((item) => ({
    productCode: item.code,
    productName: item.name,
    imageUrl: item.image.src,
    size: item.size,
    color: item.color,
    unitPriceCents: item.unitPrice,
    quantity: item.quantity,
  }));

  try {
    const orderId = await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(orders)
        .values({
          userId,
          expiresAt,
          subtotalCents: items.reduce(
            (total, item) => total + item.lineTotal,
            0,
          ),
        })
        .returning({ id: orders.id });

      await tx
        .insert(orderItems)
        .values(snapshot.map((item) => ({ ...item, orderId: order.id })));

      const demand = stockDemand(
        items.map(({ code, size, quantity }) => ({ code, size, quantity })),
      );
      for (const line of demand) {
        const taken = await moveStock(tx, line, -line.quantity);
        if (taken.length === 0) throw new OutOfStock();
      }
      return order.id;
    });
    return { ok: true, orderId, items: snapshot, expiresAt };
  } catch (error) {
    if (error instanceof OutOfStock) {
      return { ok: false, reason: "out-of-stock" };
    }
    if (isUniqueViolation(error)) return { ok: false, reason: "in-progress" };
    throw error;
  }
}

/** Saves the session. False if the order stopped being pending meanwhile. */
export async function attachSession(
  db: Database,
  orderId: string,
  sessionId: string,
) {
  const updated = await db
    .update(orders)
    .set({ stripeCheckoutSessionId: sessionId })
    .where(and(eq(orders.id, orderId), eq(orders.status, "pending")))
    .returning({ id: orders.id });
  return updated.length > 0;
}

/**
 * For an order that never got a session, or whose session the shopper never
 * received. No payment page exists for it, so stock can go back immediately.
 */
export async function cancelUnstartedOrder(db: Database, orderId: string) {
  await db.transaction(async (tx) => {
    const order = await lockOrder(tx, orderId);
    if (order?.status !== "pending") return;

    await tx
      .update(orders)
      .set({ status: "cancelled" })
      .where(eq(orders.id, orderId));
    await releaseStock(tx, orderId);
  });
}

function toSnapshot(session: Stripe.Checkout.Session): SessionSnapshot {
  const { payment_intent: intent } = session;
  return {
    status: session.status,
    paymentStatus: session.payment_status,
    paymentIntentStatus:
      typeof intent === "object" && intent !== null ? intent.status : null,
    currency: session.currency,
    amountSubtotal: session.amount_subtotal,
    amountShipping: session.total_details?.amount_shipping ?? null,
    amountTax: session.total_details?.amount_tax ?? 0,
    amountTotal: session.amount_total,
  };
}

function shippingDetails(session: Stripe.Checkout.Session) {
  const details = session.collected_information?.shipping_details;
  if (!details) return { shippingName: null, shippingAddress: null };

  const { address } = details;
  const shippingAddress: ShippingAddress = {
    line1: address.line1 ?? null,
    line2: address.line2 ?? null,
    city: address.city ?? null,
    state: address.state ?? null,
    postalCode: address.postal_code ?? null,
    country: address.country ?? null,
  };
  return { shippingName: details.name, shippingAddress };
}

/**
 * Applies a Checkout Session to its order. Safe to call repeatedly and at the
 * same time: the row lock serialises callers, and stock only moves when this
 * call is the one that changed the status.
 */
export async function applySession(
  db: Database,
  session: Stripe.Checkout.Session,
  event?: StripeEventRef,
) {
  const orderId = session.client_reference_id;

  return db.transaction(async (tx) => {
    if (!(await claimEvent(tx, event))) return undefined;
    if (!isUuid(orderId)) return undefined;

    const order = await lockOrder(tx, orderId);
    if (!order) return undefined;

    if (
      order.stripeCheckoutSessionId &&
      order.stripeCheckoutSessionId !== session.id
    ) {
      console.error(
        `Order ${order.id}: ignoring unexpected session ${session.id}`,
      );
      return order;
    }

    const snapshot = toSnapshot(session);
    const next = nextOrderState(order, snapshot);
    if (next.status === order.status) return order;

    if (next.problem) {
      console.error(`Order ${order.id} needs review: ${next.problem}`);
    }

    const shippingCents = snapshot.amountShipping;
    const intent = session.payment_intent;
    const completed =
      session.status === "complete"
        ? {
            stripePaymentIntentId:
              typeof intent === "string" ? intent : (intent?.id ?? null),
            email: session.customer_details?.email ?? null,
            shippingCents,
            shippingMethod:
              shippingMethodFor(order.subtotalCents, shippingCents) ?? null,
            taxCents: snapshot.amountTax,
            totalCents: snapshot.amountTotal,
            ...shippingDetails(session),
          }
        : {};

    const [updated] = await tx
      .update(orders)
      .set({
        status: next.status,
        stripeCheckoutSessionId: session.id,
        paidAt: next.status === "paid" ? new Date() : order.paidAt,
        ...completed,
      })
      .where(eq(orders.id, order.id))
      .returning();

    if (next.releaseStock) await releaseStock(tx, order.id);
    return updated;
  });
}

/** Reads the session from Stripe's API, then applies that current state. */
export async function syncOrderFromSession(
  db: Database,
  stripe: Stripe,
  sessionId: string,
  event?: StripeEventRef,
) {
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["payment_intent"],
  });
  return applySession(db, session, event);
}

/**
 * Ends a session so it can't be paid, then records what happened. Stock is only
 * released once Stripe confirms this, which rules out a late payment on stock
 * that has gone back on sale. Stripe refuses if the session already finished,
 * and the sync then picks up that real outcome instead.
 */
export async function expireOrderSession(
  db: Database,
  stripe: Stripe,
  sessionId: string,
) {
  try {
    await stripe.checkout.sessions.expire(sessionId);
  } catch (error) {
    if (!(error instanceof Stripe.errors.StripeInvalidRequestError)) {
      throw error;
    }
  }
  return syncOrderFromSession(db, stripe, sessionId);
}

/** A session that may still be starting gets this long before it's cancelled. */
const UNSTARTED_ORDER_GRACE_MS = 2 * 60_000;

export const isStaleUnstartedOrder = (createdAt: Date) =>
  Date.now() - createdAt.getTime() > UNSTARTED_ORDER_GRACE_MS;

/**
 * Clears a shopper's earlier checkout so they don't compete with their own
 * reservation. If it turns out to have been paid, they must not pay again.
 */
export async function supersedePendingOrder(
  db: Database,
  stripe: Stripe,
  userId: string,
): Promise<
  { status: "clear" | "starting" } | { status: "completed"; orderId: string }
> {
  const [pending] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.status, "pending")));
  if (!pending) return { status: "clear" };

  if (!pending.stripeCheckoutSessionId) {
    if (!isStaleUnstartedOrder(pending.createdAt)) {
      return { status: "starting" };
    }
    await cancelUnstartedOrder(db, pending.id);
    return { status: "clear" };
  }

  const order = await expireOrderSession(
    db,
    stripe,
    pending.stripeCheckoutSessionId,
  );
  if (order?.status === "expired") return { status: "clear" };
  return order?.status === "pending"
    ? { status: "starting" }
    : { status: "completed", orderId: pending.id };
}

/**
 * The order a charge paid for: by the `order_id` metadata Stripe copies from
 * the PaymentIntent, or else by the PaymentIntent id saved when the order was
 * paid, so a charge without that metadata still finds its order.
 */
async function findChargeOrder(tx: Transaction, charge: Stripe.Charge) {
  const orderId = charge.metadata?.order_id;
  if (isUuid(orderId)) return orderId;

  const intent = charge.payment_intent;
  const intentId = typeof intent === "string" ? intent : intent?.id;
  if (!intentId) return undefined;

  const [order] = await tx
    .select({ id: orders.id })
    .from(orders)
    .where(eq(orders.stripePaymentIntentId, intentId));
  return order?.id;
}

/** Records a refund using Stripe's running total for the charge. */
export async function applyRefund(
  db: Database,
  stripe: Stripe,
  chargeId: string,
  event?: StripeEventRef,
) {
  const charge = await stripe.charges.retrieve(chargeId);

  await db.transaction(async (tx) => {
    if (!(await claimEvent(tx, event))) return;

    const orderId = await findChargeOrder(tx, charge);
    if (!orderId) {
      console.error(`Refunded charge ${charge.id} matches no order`);
      return;
    }

    const order = await lockOrder(tx, orderId);
    if (!order) return;

    const next = nextRefundState(order, charge.amount_refunded);
    if (next.kind === "retry") {
      // Rolls back the event record, so Stripe's retry is processed in full.
      throw new Error(`Refund arrived before payment on order ${order.id}`);
    }
    if (next.kind === "ignore") return;

    await tx
      .update(orders)
      .set({ status: next.status, refundedCents: next.refundedCents })
      .where(eq(orders.id, order.id));
  });
}
