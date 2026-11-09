/**
 * Checkout rules. Pure and free of database or network access, like `cart.ts`.
 *
 * Everything sent to Stripe is built here from server data. The shopper's
 * browser supplies no prices, rates or totals.
 */

import type Stripe from "stripe";

import type { CartItemRef, CartLine, CartView } from "@/lib/cart";

export const SHOP_CURRENCY = "usd";
export const SHIPPING_COUNTRIES = ["US"] as const;

/** Standard delivery is free strictly over this subtotal ("over $50"). */
export const FREE_SHIPPING_OVER_CENTS = 5000;
const STANDARD_SHIPPING_CENTS = 500;
const EXPRESS_SHIPPING_CENTS = 1500;

/**
 * Off until Stripe Tax has a head office address and registrations. Stripe
 * collects nothing without a registration and reports no error, so turning
 * this on alone isn't enough.
 */
export const AUTOMATIC_TAX_ENABLED = false;

/**
 * How long a checkout holds stock. Stripe's minimum is 30 minutes after the
 * session is created, so this allows a minute for the request and clock skew.
 */
export const CHECKOUT_HOLD_MINUTES = 31;

/** Groups these sessions in Stripe's Dashboard. */
const INTEGRATION_IDENTIFIER = "fashion_store_checkout_qkzvmtrw";

export type ShippingOption = {
  label: string;
  /** Minor units (cents). */
  amount: number;
  /** Delivery estimate in business days. */
  minDays: number;
  maxDays: number;
};

export function shippingOptions(subtotal: number): ShippingOption[] {
  return [
    {
      label: "Standard delivery",
      amount: subtotal > FREE_SHIPPING_OVER_CENTS ? 0 : STANDARD_SHIPPING_CENTS,
      minDays: 3,
      maxDays: 5,
    },
    {
      label: "Express delivery",
      amount: EXPRESS_SHIPPING_CENTS,
      minDays: 1,
      maxDays: 1,
    },
  ];
}

/** The option a charged amount belongs to, if it was on offer at all. */
export function shippingMethodFor(subtotal: number, amount: number | null) {
  return shippingOptions(subtotal).find((option) => option.amount === amount)
    ?.label;
}

/**
 * What the bag shows before Stripe's page, assuming standard delivery. The
 * shopper picks delivery on Stripe's page, which has the final total.
 */
export function checkoutEstimate(subtotal: number) {
  const [standard, express] = shippingOptions(subtotal);
  return {
    standardDelivery: standard.amount,
    expressDelivery: express.amount,
    total: subtotal + standard.amount,
    /** Cents still needed for free standard delivery; 0 once it's free. */
    toFreeDelivery:
      standard.amount === 0 ? 0 : FREE_SHIPPING_OVER_CENTS + 1 - subtotal,
  };
}

/** "3–5 business days" for a saved shipping method, when it's a known one. */
export function deliveryWindow(method: string | null) {
  const option = shippingOptions(0).find(({ label }) => label === method);
  if (!option) return undefined;
  const { minDays, maxDays } = option;
  if (minDays !== maxDays) return `${minDays}–${maxDays} business days`;
  return `${maxDays} business ${maxDays === 1 ? "day" : "days"}`;
}

export type CheckoutNotice = { title: string; detail: string };

const CHECKOUT_NOTICES = new Map<string, CheckoutNotice>([
  [
    "cancelled",
    {
      title: "Checkout cancelled",
      detail:
        "You haven't been charged, and your bag is just as you left it. Check out again whenever you're ready.",
    },
  ],
  [
    "expired",
    {
      title: "Your checkout timed out",
      detail:
        "You haven't been charged. We released the items we were holding, so check your bag before trying again.",
    },
  ],
  [
    "unfinished",
    {
      title: "Your payment wasn't finished",
      detail:
        "You haven't been charged. Check out again to pick up where you left off.",
    },
  ],
]);

/** Copy for `/cart?checkout=`. Other URL values show nothing. */
export function checkoutNotice(value: string | string[] | undefined) {
  return typeof value === "string" ? CHECKOUT_NOTICES.get(value) : undefined;
}

/** Why checkout can't start yet, or undefined when the bag is ready. */
export function checkoutBlocker(cart: CartView): string | undefined {
  if (cart.removedCount > 0) {
    return "An item in your bag is no longer available. Please review your bag.";
  }
  if (cart.items.length === 0) return "Your bag is empty.";
  if (cart.items.some((item) => item.status === "sold-out")) {
    return "An item in your bag has sold out. Remove it to check out.";
  }
  if (cart.items.some((item) => item.status === "reduced")) {
    return "We lowered a quantity to match our stock. Please review your bag.";
  }
  return undefined;
}

export type StockDemand = { code: string; size: string; quantity: number };

/** One key per product and size, the unit stock is kept in. */
export const stockKey = (code: string, size: string) =>
  JSON.stringify([code, size]);

/**
 * Units needed per product and size, since colours share a size's stock.
 * Sorted so every transaction takes row locks in the same order, which is what
 * stops two checkouts deadlocking.
 */
export function stockDemand(items: StockDemand[]): StockDemand[] {
  const totals = new Map<string, StockDemand>();
  for (const { code, size, quantity } of items) {
    const key = stockKey(code, size);
    const existing = totals.get(key);
    if (existing) existing.quantity += quantity;
    else totals.set(key, { code, size, quantity });
  }
  return [...totals.values()].sort(
    (a, b) => a.code.localeCompare(b.code) || a.size.localeCompare(b.size),
  );
}

/** Takes bought units out of the bag and leaves anything added since. */
export function subtractOrderFromCart(
  lines: CartLine[],
  ordered: (CartItemRef & { quantity: number })[],
): CartLine[] {
  return lines.flatMap((line) => {
    const bought = ordered.find(
      (item) =>
        item.code === line.code &&
        item.size === line.size &&
        item.color === line.color,
    );
    const quantity = line.quantity - (bought?.quantity ?? 0);
    return quantity > 0 ? [{ ...line, quantity }] : [];
  });
}

export type CheckoutSessionItem = {
  productCode: string;
  productName: string;
  imageUrl: string;
  size: string;
  color: string;
  unitPriceCents: number;
  quantity: number;
};

export function buildCheckoutSession({
  orderId,
  email,
  baseUrl,
  expiresAt,
  items,
  subtotalCents,
}: {
  orderId: string;
  email: string;
  /** From configuration, never from the request's Host header. */
  baseUrl: string;
  expiresAt: Date;
  items: CheckoutSessionItem[];
  subtotalCents: number;
}): Stripe.Checkout.SessionCreateParams {
  return {
    mode: "payment",
    client_reference_id: orderId,
    customer_email: email,
    expires_at: Math.floor(expiresAt.getTime() / 1000),
    success_url: `${baseUrl}/checkout/complete?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/checkout/cancel?order=${orderId}`,
    integration_identifier: INTEGRATION_IDENTIFIER,
    // Keeps every amount in USD so it can be compared to the order exactly.
    adaptive_pricing: { enabled: false },
    automatic_tax: { enabled: AUTOMATIC_TAX_ENABLED },
    // Copied onto the charge, which is how a refund finds its order.
    payment_intent_data: { metadata: { order_id: orderId } },
    shipping_address_collection: {
      allowed_countries: [...SHIPPING_COUNTRIES],
    },
    shipping_options: shippingOptions(subtotalCents).map((option) => ({
      shipping_rate_data: {
        type: "fixed_amount",
        display_name: option.label,
        fixed_amount: { amount: option.amount, currency: SHOP_CURRENCY },
        delivery_estimate: {
          minimum: { unit: "business_day", value: option.minDays },
          maximum: { unit: "business_day", value: option.maxDays },
        },
      },
    })),
    line_items: items.map((item) => ({
      quantity: item.quantity,
      price_data: {
        currency: SHOP_CURRENCY,
        unit_amount: item.unitPriceCents,
        product_data: {
          name: item.productName,
          description: [`Size ${item.size}`, item.color]
            .filter(Boolean)
            .join(" · "),
          images: [item.imageUrl],
          metadata: { code: item.productCode },
        },
      },
    })),
  };
}
