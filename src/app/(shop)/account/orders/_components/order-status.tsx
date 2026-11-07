import { Badge } from "@/components/ui/badge";
import type { NoticeTone } from "@/components/ui/notice";
import { formatPrice } from "@/components/ui/price";
import type { OrderStatus } from "@/lib/order-status";

type StatusCopy = {
  label: string;
  badge: "success" | "neutral";
  tone: NoticeTone;
  title: string;
  detail: string;
  /** False while no purchase has actually been made. */
  placed: boolean;
  action?: { label: string; href: string };
};

const toBag = { label: "Back to your bag", href: "/cart" };
const toShop = { label: "Continue shopping", href: "/collections" };

/**
 * Comes only from the status in our database, which only verified Stripe data
 * can change. `processing` must never read as paid.
 */
const statusCopy: Record<OrderStatus, StatusCopy> = {
  pending: {
    label: "Confirming payment",
    badge: "neutral",
    tone: "waiting",
    title: "We're confirming your payment",
    detail: "This usually takes a few moments. You don't need to pay again.",
    placed: false,
    action: toBag,
  },
  processing: {
    label: "Confirming payment",
    badge: "neutral",
    tone: "waiting",
    title: "We're confirming your payment",
    detail:
      "Your bank can take a few days to confirm this payment. We're holding your items in the meantime, and your order will update once it's confirmed.",
    placed: true,
  },
  paid: {
    label: "Paid",
    badge: "success",
    tone: "success",
    title: "Thank you for your order",
    detail: "We've received your payment and your order is placed.",
    placed: true,
  },
  payment_failed: {
    label: "Payment failed",
    badge: "neutral",
    tone: "problem",
    title: "Your payment didn't go through",
    detail:
      "You haven't been charged, and we've released your items. You're welcome to order again with another payment method.",
    placed: false,
    action: toShop,
  },
  expired: {
    label: "Not completed",
    badge: "neutral",
    tone: "info",
    title: "This checkout wasn't completed",
    detail: "You haven't been charged, and we've released your items.",
    placed: false,
    action: toBag,
  },
  cancelled: {
    label: "Cancelled",
    badge: "neutral",
    tone: "info",
    title: "This checkout was cancelled",
    detail: "You haven't been charged, and we've released your items.",
    placed: false,
    action: toBag,
  },
  refunded: {
    label: "Refunded",
    badge: "neutral",
    tone: "info",
    title: "This order has been refunded",
    detail: "We've refunded this order in full.",
    placed: true,
  },
  needs_review: {
    label: "Being reviewed",
    badge: "neutral",
    tone: "waiting",
    title: "We're reviewing this payment",
    detail:
      "We're checking the details of this payment and will contact you if we need anything.",
    placed: true,
  },
};

/** A part refund leaves the order `paid`, so only the amount shows it. */
export function orderStatusNotice(
  status: OrderStatus,
  refundedCents = 0,
): StatusCopy {
  if (status !== "paid" || refundedCents === 0) return statusCopy[status];
  return {
    ...statusCopy.paid,
    label: "Partly refunded",
    badge: "neutral",
    tone: "info",
    title: "Part of this order has been refunded",
    detail: `We've refunded ${formatPrice(refundedCents)} of this order.`,
  };
}

export function OrderStatusBadge({
  status,
  refundedCents,
}: {
  status: OrderStatus;
  refundedCents?: number;
}) {
  const { label, badge } = orderStatusNotice(status, refundedCents);
  return <Badge tone={badge}>{label}</Badge>;
}
