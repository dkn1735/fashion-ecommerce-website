import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { CartItem, CartLine, CartView } from "./cart";
import {
  buildCheckoutSession,
  checkoutBlocker,
  checkoutEstimate,
  checkoutNotice,
  deliveryWindow,
  FREE_SHIPPING_OVER_CENTS,
  shippingMethodFor,
  shippingOptions,
  stockDemand,
  subtractOrderFromCart,
} from "./checkout";

function item(overrides: Partial<CartItem> = {}): CartItem {
  return {
    code: "P01",
    size: "M",
    color: "Black",
    slug: "tee",
    name: "Tee",
    image: { src: "https://images.unsplash.com/tee.jpg", alt: "Tee" },
    unitPrice: 1800,
    quantity: 1,
    limit: 3,
    lineTotal: 1800,
    status: "ok",
    ...overrides,
  };
}

function cart(items: CartItem[], overrides: Partial<CartView> = {}): CartView {
  return {
    items,
    removedCount: 0,
    itemCount: items.reduce((total, line) => total + line.quantity, 0),
    subtotal: items.reduce((total, line) => total + line.lineTotal, 0),
    ...overrides,
  };
}

describe("shippingOptions", () => {
  test("charges for standard at exactly the threshold", () => {
    const [standard, express] = shippingOptions(FREE_SHIPPING_OVER_CENTS);
    assert.equal(standard.amount, 500);
    assert.equal(express.amount, 1500);
  });

  test("makes standard free one cent over the threshold", () => {
    const [standard, express] = shippingOptions(FREE_SHIPPING_OVER_CENTS + 1);
    assert.equal(standard.amount, 0);
    assert.equal(express.amount, 1500);
  });
});

describe("shippingMethodFor", () => {
  test("names the option matching the charged amount", () => {
    assert.equal(shippingMethodFor(1000, 500), "Standard delivery");
    assert.equal(shippingMethodFor(9000, 0), "Standard delivery");
    assert.equal(shippingMethodFor(9000, 1500), "Express delivery");
  });

  test("rejects an amount this subtotal could not have been offered", () => {
    assert.equal(shippingMethodFor(1000, 0), undefined);
    assert.equal(shippingMethodFor(9000, 500), undefined);
    assert.equal(shippingMethodFor(1000, null), undefined);
  });
});

describe("checkoutEstimate", () => {
  test("adds standard delivery below the threshold", () => {
    assert.deepEqual(checkoutEstimate(3200), {
      standardDelivery: 500,
      expressDelivery: 1500,
      total: 3700,
      toFreeDelivery: 1801,
    });
  });

  test("still needs one more cent at exactly the threshold", () => {
    const estimate = checkoutEstimate(FREE_SHIPPING_OVER_CENTS);
    assert.equal(estimate.total, 5500);
    assert.equal(estimate.toFreeDelivery, 1);
  });

  test("has nothing left to reach once delivery is free", () => {
    const estimate = checkoutEstimate(6800);
    assert.equal(estimate.standardDelivery, 0);
    assert.equal(estimate.total, 6800);
    assert.equal(estimate.toFreeDelivery, 0);
  });
});

describe("deliveryWindow", () => {
  test("describes each delivery option", () => {
    assert.equal(deliveryWindow("Standard delivery"), "3–5 business days");
    assert.equal(deliveryWindow("Express delivery"), "1 business day");
  });

  test("has nothing to say about an unknown method", () => {
    assert.equal(deliveryWindow(null), undefined);
    assert.equal(deliveryWindow("Drone"), undefined);
  });
});

describe("checkoutNotice", () => {
  test("explains each way of coming back without paying", () => {
    assert.match(checkoutNotice("cancelled")?.title ?? "", /cancelled/i);
    assert.match(checkoutNotice("expired")?.title ?? "", /timed out/i);
    assert.match(checkoutNotice("unfinished")?.title ?? "", /finished/i);
  });

  test("ignores anything else in the URL", () => {
    assert.equal(checkoutNotice(undefined), undefined);
    assert.equal(checkoutNotice("constructor"), undefined);
    assert.equal(checkoutNotice(["cancelled", "expired"]), undefined);
  });
});

describe("checkoutBlocker", () => {
  test("allows a bag that matches what the shopper saw", () => {
    assert.equal(checkoutBlocker(cart([item()])), undefined);
  });

  test("blocks an empty bag", () => {
    assert.match(checkoutBlocker(cart([])) ?? "", /empty/i);
  });

  test("blocks when an item was removed", () => {
    assert.match(
      checkoutBlocker(cart([item()], { removedCount: 1 })) ?? "",
      /no longer available/i,
    );
  });

  test("blocks when a quantity was lowered", () => {
    assert.match(
      checkoutBlocker(cart([item({ status: "reduced" })])) ?? "",
      /review/i,
    );
  });

  test("blocks a sold-out line rather than dropping it silently", () => {
    assert.match(
      checkoutBlocker(cart([item({ status: "sold-out", quantity: 0 })])) ?? "",
      /sold out/i,
    );
  });
});

describe("stockDemand", () => {
  test("adds up colours of one size, which share stock", () => {
    assert.deepEqual(
      stockDemand([
        { code: "P01", size: "M", quantity: 2 },
        { code: "P01", size: "M", quantity: 1 },
      ]),
      [{ code: "P01", size: "M", quantity: 3 }],
    );
  });

  test("sorts rows so concurrent checkouts lock them in the same order", () => {
    assert.deepEqual(
      stockDemand([
        { code: "P02", size: "S", quantity: 1 },
        { code: "P01", size: "M", quantity: 1 },
        { code: "P01", size: "L", quantity: 1 },
      ]).map(({ code, size }) => `${code}-${size}`),
      ["P01-L", "P01-M", "P02-S"],
    );
  });
});

describe("subtractOrderFromCart", () => {
  const ordered = { code: "P01", size: "M", color: "Black", quantity: 2 };

  test("removes a line that was fully bought", () => {
    assert.deepEqual(
      subtractOrderFromCart([{ ...ordered }], [{ ...ordered }]),
      [],
    );
  });

  test("keeps what was added in another tab while paying", () => {
    const lines: CartLine[] = [
      { ...ordered, quantity: 3 },
      { code: "P02", size: "S", color: "", quantity: 1 },
    ];
    assert.deepEqual(subtractOrderFromCart(lines, [ordered]), [
      { ...ordered, quantity: 1 },
      { code: "P02", size: "S", color: "", quantity: 1 },
    ]);
  });

  test("treats another colour of the same size as a different line", () => {
    const white = { ...ordered, color: "White" };
    assert.deepEqual(subtractOrderFromCart([white], [ordered]), [white]);
  });
});

describe("buildCheckoutSession", () => {
  const params = buildCheckoutSession({
    orderId: "order-1",
    email: "shopper@example.com",
    baseUrl: "https://shop.example",
    expiresAt: new Date("2026-01-01T00:31:00Z"),
    items: [
      {
        productCode: "P01",
        productName: "Tee",
        imageUrl: "https://images.unsplash.com/tee.jpg",
        size: "M",
        color: "Black",
        unitPriceCents: 1800,
        quantity: 2,
      },
    ],
    subtotalCents: 3600,
  });

  test("charges the database price in the shop currency", () => {
    const [line] = params.line_items ?? [];
    assert.equal(line.quantity, 2);
    assert.equal(line.price_data?.unit_amount, 1800);
    assert.equal(line.price_data?.currency, "usd");
  });

  test("links the session and its charge back to the order", () => {
    assert.equal(params.client_reference_id, "order-1");
    assert.equal(params.payment_intent_data?.metadata?.order_id, "order-1");
  });

  test("leaves payment methods to Stripe's dynamic selection", () => {
    assert.equal("payment_method_types" in params, false);
  });

  test("keeps amounts exact by turning off conversion and discounts", () => {
    assert.equal(params.adaptive_pricing?.enabled, false);
    assert.notEqual(params.allow_promotion_codes, true);
  });

  test("ships to the US only", () => {
    assert.deepEqual(params.shipping_address_collection?.allowed_countries, [
      "US",
    ]);
  });

  test("offers the server's shipping rates", () => {
    assert.deepEqual(
      params.shipping_options?.map(
        (option) => option.shipping_rate_data?.fixed_amount?.amount,
      ),
      [500, 1500],
    );
  });

  test("returns to our own routes with absolute URLs", () => {
    assert.equal(
      params.success_url,
      "https://shop.example/checkout/complete?session_id={CHECKOUT_SESSION_ID}",
    );
    assert.equal(
      params.cancel_url,
      "https://shop.example/checkout/cancel?order=order-1",
    );
  });

  test("converts the expiry to Unix seconds", () => {
    assert.equal(params.expires_at, 1767227460);
  });
});
