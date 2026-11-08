/**
 * Order state rules. Pure, so every transition can be tested without a
 * database or Stripe.
 *
 * Each input is the current state read from Stripe's API, never the contents of
 * an event, so the result doesn't depend on the order events arrive in.
 * Applying the same input twice changes nothing and can't release stock twice.
 */

import { SHOP_CURRENCY, shippingMethodFor } from "@/lib/checkout";

export type OrderStatus =
  | "pending"
  | "processing"
  | "paid"
  | "payment_failed"
  | "expired"
  | "cancelled"
  | "refunded"
  | "needs_review";

export type OrderSnapshot = {
  status: OrderStatus;
  subtotalCents: number;
  currency: string;
};

/** The parts of a Checkout Session that decide an order's status. */
export type SessionSnapshot = {
  status: string | null;
  paymentStatus: string;
  paymentIntentStatus: string | null;
  currency: string | null;
  amountSubtotal: number | null;
  amountShipping: number | null;
  amountTax: number;
  amountTotal: number | null;
};

export type OrderState = {
  status: OrderStatus;
  releaseStock: boolean;
  /** Why a person needs to look at this order. */
  problem?: string;
};

/** Orders whose payment isn't settled, so their stock is still held. */
export const ACTIVE_ORDER_STATUSES = [
  "pending",
  "processing",
] as const satisfies readonly OrderStatus[];

export function isActiveOrder(status: OrderStatus) {
  return (ACTIVE_ORDER_STATUSES as readonly OrderStatus[]).includes(status);
}

const hasBeenPaid = (session: SessionSnapshot) =>
  session.status === "complete" &&
  (session.paymentStatus === "paid" ||
    session.paymentStatus === "no_payment_required");

function amountProblem(
  order: OrderSnapshot,
  session: SessionSnapshot,
): string | undefined {
  if (session.currency !== order.currency || order.currency !== SHOP_CURRENCY) {
    return `currency ${session.currency} doesn't match ${order.currency}`;
  }
  if (session.amountSubtotal !== order.subtotalCents) {
    return `subtotal ${session.amountSubtotal} doesn't match ${order.subtotalCents}`;
  }
  if (!shippingMethodFor(order.subtotalCents, session.amountShipping)) {
    return `shipping ${session.amountShipping} wasn't offered`;
  }
  const expected =
    order.subtotalCents + (session.amountShipping ?? 0) + session.amountTax;
  if (session.amountTotal !== expected) {
    return `total ${session.amountTotal} doesn't match ${expected}`;
  }
  return undefined;
}

/**
 * Stripe reports `complete` and `unpaid` both while a delayed payment settles
 * and after it fails. Only the PaymentIntent can tell them apart.
 */
const paymentFailed = (session: SessionSnapshot) =>
  session.paymentIntentStatus === "requires_payment_method" ||
  session.paymentIntentStatus === "canceled";

export function nextOrderState(
  order: OrderSnapshot,
  session: SessionSnapshot,
): OrderState {
  const unchanged = { status: order.status, releaseStock: false };

  if (!isActiveOrder(order.status)) {
    // Stock from these orders has gone back on sale, so it can't be retaken.
    const released =
      order.status === "expired" ||
      order.status === "cancelled" ||
      order.status === "payment_failed";
    if (released && hasBeenPaid(session)) {
      return {
        status: "needs_review",
        releaseStock: false,
        problem: `payment received for a ${order.status} order`,
      };
    }
    return unchanged;
  }

  if (hasBeenPaid(session)) {
    const problem = amountProblem(order, session);
    return problem
      ? { status: "needs_review", releaseStock: false, problem }
      : { status: "paid", releaseStock: false };
  }

  if (session.status === "complete") {
    return paymentFailed(session)
      ? { status: "payment_failed", releaseStock: true }
      : { status: "processing", releaseStock: false };
  }

  if (session.status === "expired" && order.status === "pending") {
    return { status: "expired", releaseStock: true };
  }

  return unchanged;
}

export type RefundState =
  | { kind: "apply"; status: OrderStatus; refundedCents: number }
  /** The payment isn't recorded yet, so Stripe should deliver this again. */
  | { kind: "retry" }
  | { kind: "ignore" };

/** Uses Stripe's running total, so repeating an event gives the same result. */
export function nextRefundState(
  order: { status: OrderStatus; totalCents: number | null },
  amountRefunded: number,
): RefundState {
  if (isActiveOrder(order.status)) return { kind: "retry" };

  if (order.status === "paid" || order.status === "refunded") {
    const full =
      order.totalCents !== null && amountRefunded >= order.totalCents;
    return {
      kind: "apply",
      status: full ? "refunded" : "paid",
      refundedCents: amountRefunded,
    };
  }
  if (order.status === "needs_review") {
    return {
      kind: "apply",
      status: "needs_review",
      refundedCents: amountRefunded,
    };
  }
  return { kind: "ignore" };
}
