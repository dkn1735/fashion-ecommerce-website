import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { notFoundMetadata } from "@/components/layout/not-found-message";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { getOrderForPage } from "@/lib/order-queries";
import { requireUser } from "@/lib/session";

import { formatDate } from "../../_components/detail-list";
import {
  OrderDelivery,
  OrderItems,
  OrderSummary,
} from "../_components/order-details";
import {
  OrderStatusBadge,
  orderStatusNotice,
} from "../_components/order-status";

export async function generateMetadata({
  params,
}: PageProps<"/account/orders/[id]">): Promise<Metadata> {
  const { user } = await requireUser();
  const order = await getOrderForPage(user.id, (await params).id);
  return {
    ...(order ? { title: "Order details" } : notFoundMetadata),
    robots: { index: false },
  };
}

export default async function OrderPage({
  params,
}: PageProps<"/account/orders/[id]">) {
  const { user } = await requireUser();
  const { id } = await params;

  // Scoped to this shopper, so someone else's order is a plain 404.
  const order = await getOrderForPage(user.id, id);
  if (!order) notFound();

  const notice = orderStatusNotice(order.status, order.refundedCents);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <Link
          href="/account/orders"
          className="flex w-fit items-center gap-1 text-xs link"
        >
          <ArrowLeft className="size-3.5" strokeWidth={1.75} aria-hidden />
          All orders
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl tracking-tight md:text-2xl">
            Order #{order.number}
          </h2>
          <OrderStatusBadge
            status={order.status}
            refundedCents={order.refundedCents}
          />
        </div>
        <p className="text-muted">
          {notice.placed ? "Placed" : "Started"} {formatDate(order.createdAt)}
        </p>
      </header>

      <Notice role="status" tone={notice.tone} title={notice.title}>
        <div className="flex flex-col items-start gap-3">
          <p>{notice.detail}</p>
          {notice.action && (
            <Link
              href={notice.action.href}
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              {notice.action.label}
            </Link>
          )}
        </div>
      </Notice>

      {/* Source order is the phone order, so the total follows the items. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-x-12">
        <OrderItems order={order} />
        <div className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <OrderSummary order={order} />
        </div>
        <OrderDelivery order={order} />
      </div>
    </div>
  );
}
