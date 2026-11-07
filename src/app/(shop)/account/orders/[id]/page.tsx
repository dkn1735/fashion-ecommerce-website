import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Price } from "@/components/ui/price";
import { deliveryWindow } from "@/lib/checkout";
import { getOrder } from "@/lib/order-queries";
import { requireUser } from "@/lib/session";

import { DetailList, formatDate } from "../../_components/detail-list";
import {
  OrderStatusBadge,
  orderStatusNotice,
} from "../_components/order-status";

export const metadata: Metadata = {
  title: "Order details",
  robots: { index: false },
};

function SummaryRow({
  label,
  amount,
  total = false,
}: {
  label: string;
  amount: number;
  total?: boolean;
}) {
  return (
    <div
      className={
        total
          ? "flex items-baseline justify-between gap-4 border-t pt-2 font-bold"
          : "flex items-baseline justify-between gap-4"
      }
    >
      <dt>{label}</dt>
      <dd>
        <Price amount={amount} />
      </dd>
    </div>
  );
}

export default async function OrderPage({
  params,
}: PageProps<"/account/orders/[id]">) {
  const { user } = await requireUser();
  const { id } = await params;

  // Scoped to this shopper, so someone else's order is a plain 404.
  const order = await getOrder(user.id, id);
  if (!order) notFound();

  const address = order.shippingAddress;
  const notice = orderStatusNotice(order.status);
  const delivery = deliveryWindow(order.shippingMethod);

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
          <OrderStatusBadge status={order.status} />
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

      <section aria-labelledby="order-items" className="flex flex-col gap-3">
        <h3 id="order-items" className="text-label text-subtle">
          Items
        </h3>
        <ul className="divide-y border-y">
          {order.items.map((item) => (
            <li key={item.id} className="flex gap-4 py-4">
              <div className="relative aspect-product w-16 shrink-0 bg-surface">
                <Image
                  src={item.imageUrl}
                  alt=""
                  fill
                  sizes="4rem"
                  className="object-cover"
                />
              </div>
              <div className="flex min-w-0 flex-1 justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="font-bold break-words">
                    {item.productName}
                  </span>
                  <span className="text-muted">
                    {[`Size ${item.size}`, item.color]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <span className="text-muted">Qty {item.quantity}</span>
                </div>
                <Price amount={item.unitPriceCents * item.quantity} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="order-summary" className="flex flex-col gap-3">
        <h3 id="order-summary" className="text-label text-subtle">
          Summary
        </h3>
        <dl className="flex flex-col gap-2 bg-surface p-5">
          <SummaryRow label="Subtotal" amount={order.subtotalCents} />
          {order.shippingCents !== null && (
            <SummaryRow
              label={order.shippingMethod ?? "Delivery"}
              amount={order.shippingCents}
            />
          )}
          {order.taxCents > 0 && (
            <SummaryRow label="Tax" amount={order.taxCents} />
          )}
          {order.totalCents !== null && (
            <SummaryRow label="Total" amount={order.totalCents} total />
          )}
          {order.refundedCents > 0 && (
            <SummaryRow label="Refunded" amount={order.refundedCents} />
          )}
        </dl>
      </section>

      {address && (
        <section
          aria-labelledby="order-delivery"
          className="flex flex-col gap-3"
        >
          <h3 id="order-delivery" className="text-label text-subtle">
            Delivery
          </h3>
          <DetailList
            items={[
              ...(order.shippingMethod
                ? [
                    {
                      label: "Method",
                      value: delivery
                        ? `${order.shippingMethod}, ${delivery}`
                        : order.shippingMethod,
                    },
                  ]
                : []),
              { label: "Name", value: order.shippingName },
              {
                label: "Address",
                value: [
                  address.line1,
                  address.line2,
                  [address.city, address.state, address.postalCode]
                    .filter(Boolean)
                    .join(", "),
                ]
                  .filter(Boolean)
                  .join(", "),
              },
              ...(order.email ? [{ label: "Email", value: order.email }] : []),
            ]}
          />
        </section>
      )}
    </div>
  );
}
