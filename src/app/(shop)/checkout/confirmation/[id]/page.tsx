import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CircleCheck, Clock, Info } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { getOrder } from "@/lib/order-queries";
import { isActiveOrder, type OrderStatus } from "@/lib/order-status";
import { requireUser } from "@/lib/session";

import { formatDate } from "../../../account/_components/detail-list";
import {
  OrderDelivery,
  OrderItems,
  OrderSummary,
} from "../../../account/orders/_components/order-details";
import {
  OrderStatusBadge,
  orderStatusNotice,
} from "../../../account/orders/_components/order-status";
import { PaymentWatcher } from "./_components/payment-watcher";

export const metadata: Metadata = {
  title: "Order confirmation",
  robots: { index: false },
};

/** What this page explains. Anything else already has a home on the order page. */
const CONFIRMATION_STATUSES: readonly OrderStatus[] = [
  "pending",
  "processing",
  "paid",
  "needs_review",
];

const icons = {
  success: CircleCheck,
  waiting: Clock,
  info: Info,
  problem: Info,
};

/**
 * Where shoppers land after Stripe. Everything shown comes from the order in
 * our database, which only verified Stripe data can change, so reaching this
 * URL proves nothing. Not under `/account`: the watcher's Server Action can't
 * sit behind the proxy (see `CLAUDE.md`).
 */
export default async function OrderConfirmationPage({
  params,
}: PageProps<"/checkout/confirmation/[id]">) {
  const { user } = await requireUser();
  const { id } = await params;

  // Scoped to this shopper, so someone else's order is a plain 404.
  const order = await getOrder(user.id, id);
  if (!order) notFound();

  const orderHref = `/account/orders/${order.id}`;
  if (!CONFIRMATION_STATUSES.includes(order.status)) redirect(orderHref);

  const notice = orderStatusNotice(order.status);
  const Icon = icons[notice.tone];
  const isPaid = order.status === "paid";

  return (
    <div className="container-page flex flex-col gap-8 pt-8 pb-12 md:gap-12 md:pt-14 md:pb-20">
      <header className="flex max-w-2xl flex-col gap-3">
        <div role="status" className="flex flex-col gap-3">
          <Icon
            className={isPaid ? "size-8 text-success" : "size-8 text-subtle"}
            strokeWidth={1.5}
            aria-hidden
          />
          <h1 className="text-2xl tracking-tight md:text-4xl">
            {notice.title}
          </h1>
          <p className="text-muted">{notice.detail}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-bold">Order #{order.number}</span>
          <OrderStatusBadge status={order.status} />
          <span className="text-muted">{formatDate(order.createdAt)}</span>
        </div>
        {isActiveOrder(order.status) && (
          <PaymentWatcher orderId={order.id} status={order.status} />
        )}
      </header>

      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_18rem] md:gap-12 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-16">
        <div className="flex min-w-0 flex-col gap-8">
          <OrderItems order={order} Heading="h2" />
          <OrderDelivery order={order} Heading="h2" />
        </div>

        <aside className="flex flex-col gap-5 md:sticky md:top-[calc(var(--header-height)+1.5rem)] md:self-start">
          <OrderSummary order={order} Heading="h2" />
          {order.totalCents === null && (
            <p className="text-xs text-muted">
              Delivery and your total appear here once your payment is
              confirmed.
            </p>
          )}
          <div className="flex flex-col gap-3">
            {order.status !== "pending" && (
              <Link
                href={orderHref}
                className={buttonVariants({ fullWidth: true })}
              >
                View order
              </Link>
            )}
            <Link
              href="/collections"
              className={buttonVariants({
                variant: "secondary",
                fullWidth: true,
              })}
            >
              Continue shopping
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
