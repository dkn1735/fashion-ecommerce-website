import type { ReactNode } from "react";
import Image from "next/image";

import { formatPrice, Price } from "@/components/ui/price";
import { deliveryWindow } from "@/lib/checkout";
import type { Order } from "@/lib/order-queries";
import { isActiveOrder } from "@/lib/order-status";

import { DetailList } from "../../_components/detail-list";

/*
 * The parts of an order shared by the order page and the confirmation page.
 * `Heading` keeps the outline right, as those pages start at different levels.
 */

type Section = { order: Order; Heading?: "h2" | "h3" };

const headingClass = "text-label text-subtle";

function SummaryRow({
  label,
  total = false,
  children,
}: {
  label: string;
  total?: boolean;
  children: ReactNode;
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
      <dd>{children}</dd>
    </div>
  );
}

export function OrderItems({ order, Heading = "h3" }: Section) {
  return (
    <section aria-labelledby="order-items" className="flex flex-col gap-3">
      <Heading id="order-items" className={headingClass}>
        Items
      </Heading>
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
                <span className="text-muted">
                  Qty {item.quantity} · {formatPrice(item.unitPriceCents)} each
                </span>
              </div>
              <Price amount={item.unitPriceCents * item.quantity} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function OrderSummary({ order, Heading = "h3" }: Section) {
  return (
    <section aria-labelledby="order-summary" className="flex flex-col gap-3">
      <Heading id="order-summary" className={headingClass}>
        Summary
      </Heading>
      <dl className="flex flex-col gap-2 bg-surface p-5">
        <SummaryRow label="Subtotal">
          <Price amount={order.subtotalCents} />
        </SummaryRow>
        {order.shippingCents !== null && (
          <SummaryRow label={order.shippingMethod ?? "Delivery"}>
            <Price amount={order.shippingCents} />
          </SummaryRow>
        )}
        {order.taxCents > 0 && (
          <SummaryRow label="Tax">
            <Price amount={order.taxCents} />
          </SummaryRow>
        )}
        <SummaryRow label="Total" total>
          {order.totalCents !== null ? (
            <Price amount={order.totalCents} />
          ) : isActiveOrder(order.status) ? (
            "To be confirmed"
          ) : (
            "Not charged"
          )}
        </SummaryRow>
        {order.refundedCents > 0 && (
          <SummaryRow label="Refunded">
            -{formatPrice(order.refundedCents)}
          </SummaryRow>
        )}
      </dl>
    </section>
  );
}

/** Renders nothing until Stripe has given us an address. */
export function OrderDelivery({ order, Heading = "h3" }: Section) {
  const address = order.shippingAddress;
  if (!address) return null;

  const delivery = deliveryWindow(order.shippingMethod);

  return (
    <section aria-labelledby="order-delivery" className="flex flex-col gap-3">
      <Heading id="order-delivery" className={headingClass}>
        Delivery
      </Heading>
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
  );
}
