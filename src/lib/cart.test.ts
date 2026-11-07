import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  addLine,
  cartStockNote,
  countItems,
  MAX_CART_LINES,
  parseCart,
  priceCart,
  reconcileCart,
  removeLine,
  serializeCart,
  setLineQuantity,
  type CartLine,
  type CartProduct,
} from "./cart";

function product(overrides: Partial<CartProduct> = {}): CartProduct {
  return {
    code: "P01",
    slug: "tee",
    name: "Tee",
    price: 1800,
    image: { src: "/tee.jpg", alt: "Tee" },
    colors: ["Black", "White"],
    stock: new Map([
      ["S", 0],
      ["M", 3],
    ]),
    ...overrides,
  };
}

const catalog = (...items: CartProduct[]) =>
  new Map(items.map((item) => [item.code, item]));

const line = (overrides: Partial<CartLine> = {}): CartLine => ({
  code: "P01",
  size: "M",
  color: "Black",
  quantity: 1,
  ...overrides,
});

describe("parseCart", () => {
  test("reads back what serializeCart wrote", () => {
    const lines = [line({ quantity: 2 }), line({ color: "White" })];
    assert.deepEqual(parseCart(serializeCart(lines)), lines);
  });

  test("treats a missing cookie as an empty cart", () => {
    assert.deepEqual(parseCart(undefined), []);
  });

  test("treats malformed JSON as an empty cart", () => {
    assert.deepEqual(parseCart("{not json"), []);
  });

  test("treats a non-array value as an empty cart", () => {
    assert.deepEqual(parseCart('{"code":"P01"}'), []);
  });

  test("ignores a cookie larger than a browser could have stored", () => {
    const huge = JSON.stringify([["P01", "M", "x".repeat(5000), 1]]);
    assert.deepEqual(parseCart(huge), []);
  });

  test("drops entries with a negative, zero or fractional quantity", () => {
    const raw = JSON.stringify([
      ["P01", "M", "Black", -1],
      ["P01", "M", "White", 0],
      ["P02", "M", "Black", 1.5],
      ["P03", "M", "Black", 2],
    ]);
    assert.deepEqual(parseCart(raw), [line({ code: "P03", quantity: 2 })]);
  });

  test("drops entries with the wrong shape or types", () => {
    const raw = JSON.stringify([
      "P01",
      ["P01", "M", "Black"],
      [1, "M", "Black", 1],
      ["P01", null, "Black", 1],
      ["P01", "M", "Black", "2"],
    ]);
    assert.deepEqual(parseCart(raw), []);
  });

  test("ignores extra fields such as a price", () => {
    const raw = JSON.stringify([["P01", "M", "Black", 1, 1]]);
    assert.deepEqual(parseCart(raw), [line()]);
  });

  test("merges duplicate lines", () => {
    const raw = JSON.stringify([
      ["P01", "M", "Black", 1],
      ["P01", "M", "Black", 2],
    ]);
    assert.deepEqual(parseCart(raw), [line({ quantity: 3 })]);
  });

  test("caps the number of lines", () => {
    const raw = JSON.stringify(
      Array.from({ length: MAX_CART_LINES + 5 }, (_, i) => [
        `P${i}`,
        "M",
        "",
        1,
      ]),
    );
    assert.equal(parseCart(raw).length, MAX_CART_LINES);
  });
});

describe("countItems", () => {
  test("sums quantities across lines", () => {
    assert.equal(
      countItems([line({ quantity: 2 }), line({ color: "White" })]),
      3,
    );
  });
});

describe("addLine", () => {
  const item = { code: "P01", size: "M", color: "Black" };

  test("adds a new line with quantity 1", () => {
    const result = addLine([], item, product());
    assert.equal(result.ok, true);
    assert.deepEqual(result.lines, [line()]);
  });

  test("increments an existing line", () => {
    const result = addLine([line()], item, product());
    assert.deepEqual(result.lines, [line({ quantity: 2 })]);
  });

  test("keeps a different colour on its own line", () => {
    const result = addLine([line()], { ...item, color: "White" }, product());
    assert.deepEqual(result.lines, [line(), line({ color: "White" })]);
  });

  test("refuses to go past the stock for that size", () => {
    const cart = [line({ quantity: 3 })];
    const result = addLine(cart, item, product());
    assert.equal(result.ok, false);
    assert.deepEqual(result.lines, cart);
    assert.match(result.message ?? "", /all 3/);
  });

  test("words the refusal naturally when only one exists", () => {
    const single = product({ stock: new Map([["M", 1]]) });
    const result = addLine([line()], item, single);
    assert.equal(result.message, "You already have the last one in your bag.");
  });

  test("shares one size's stock across colours", () => {
    const cart = [line({ quantity: 2 }), line({ color: "White" })];
    const result = addLine(cart, item, product());
    assert.equal(result.ok, false);
    assert.deepEqual(result.lines, cart);
  });

  test("refuses a sold-out size", () => {
    const result = addLine([], { ...item, size: "S" }, product());
    assert.equal(result.ok, false);
    assert.deepEqual(result.lines, []);
  });

  test("refuses an unknown product", () => {
    assert.equal(addLine([], item, undefined).ok, false);
  });

  test("refuses a size the product doesn't have", () => {
    assert.equal(addLine([], { ...item, size: "XXL" }, product()).ok, false);
  });

  test("refuses a size named after an Object prototype key", () => {
    const result = addLine([], { ...item, size: "constructor" }, product());
    assert.equal(result.ok, false);
  });

  test("refuses a colour the product doesn't have", () => {
    assert.equal(addLine([], { ...item, color: "Pink" }, product()).ok, false);
  });

  test("accepts no colour for a product without swatches", () => {
    const result = addLine([], { ...item, color: "" }, product({ colors: [] }));
    assert.equal(result.ok, true);
  });

  test("refuses a new line when the bag is full", () => {
    const cart = Array.from({ length: MAX_CART_LINES }, (_, i) =>
      line({ code: `X${i}` }),
    );
    const result = addLine(cart, item, product());
    assert.equal(result.ok, false);
    assert.equal(result.lines.length, MAX_CART_LINES);
  });

  test("still increments an existing line when the bag is full", () => {
    const cart = Array.from({ length: MAX_CART_LINES }, (_, i) =>
      i === 0 ? line() : line({ code: `X${i}` }),
    );
    assert.equal(addLine(cart, item, product()).ok, true);
  });
});

describe("setLineQuantity", () => {
  const item = { code: "P01", size: "M", color: "Black" };

  test("sets the quantity", () => {
    const result = setLineQuantity([line()], item, 2, product());
    assert.equal(result.ok, true);
    assert.deepEqual(result.lines, [line({ quantity: 2 })]);
  });

  test("clamps to the stock and says so", () => {
    const result = setLineQuantity([line()], item, 99, product());
    assert.equal(result.ok, true);
    assert.deepEqual(result.lines, [line({ quantity: 3 })]);
    assert.match(result.message ?? "", /Only 3/);
  });

  test("clamps against units held by another colour", () => {
    const cart = [line(), line({ color: "White", quantity: 2 })];
    const result = setLineQuantity(cart, item, 3, product());
    assert.equal(result.lines[0].quantity, 1);
  });

  for (const quantity of [0, -1, 1.5, Number.NaN]) {
    test(`rejects a quantity of ${quantity}`, () => {
      const result = setLineQuantity([line()], item, quantity, product());
      assert.equal(result.ok, false);
      assert.deepEqual(result.lines, [line()]);
    });
  }

  test("rejects a line that isn't in the cart", () => {
    assert.equal(setLineQuantity([], item, 1, product()).ok, false);
  });

  test("rejects when the product no longer exists", () => {
    assert.equal(setLineQuantity([line()], item, 1, undefined).ok, false);
  });
});

describe("removeLine", () => {
  test("removes only the matching line", () => {
    const cart = [line(), line({ color: "White" })];
    assert.deepEqual(
      removeLine(cart, { code: "P01", size: "M", color: "Black" }),
      [line({ color: "White" })],
    );
  });
});

describe("reconcileCart", () => {
  test("lowers a quantity to the current stock", () => {
    const lines = reconcileCart([line({ quantity: 9 })], catalog(product()));
    assert.deepEqual(lines, [line({ quantity: 3 })]);
  });

  test("drops lines whose product, size or colour is gone", () => {
    const lines = reconcileCart(
      [line({ code: "GONE" }), line({ size: "XXL" }), line({ color: "Pink" })],
      catalog(product()),
    );
    assert.deepEqual(lines, []);
  });

  test("keeps a sold-out line so it stays visible and removable", () => {
    const lines = reconcileCart([line({ size: "S" })], catalog(product()));
    assert.deepEqual(lines, [line({ size: "S" })]);
  });
});

describe("priceCart", () => {
  test("computes the subtotal from current prices", () => {
    const view = priceCart(
      [line({ quantity: 2 }), line({ code: "P02" })],
      catalog(product(), product({ code: "P02", price: 500 })),
    );
    assert.equal(view.subtotal, 4100);
    assert.equal(view.itemCount, 3);
    assert.equal(view.items[0].lineTotal, 3600);
  });

  test("charges the sale price, not compareAt", () => {
    const view = priceCart(
      [line()],
      catalog(product({ price: 6900, compareAt: 8900 })),
    );
    assert.equal(view.subtotal, 6900);
    assert.equal(view.items[0].compareAt, 8900);
  });

  test("prices a reduced line at the reduced quantity", () => {
    const view = priceCart([line({ quantity: 9 })], catalog(product()));
    assert.equal(view.items[0].status, "reduced");
    assert.equal(view.items[0].quantity, 3);
    assert.equal(view.subtotal, 5400);
  });

  test("excludes a sold-out line from the subtotal", () => {
    const view = priceCart([line({ size: "S" }), line()], catalog(product()));
    assert.equal(view.items[0].status, "sold-out");
    assert.equal(view.items[0].lineTotal, 0);
    assert.equal(view.subtotal, 1800);
    assert.equal(view.itemCount, 1);
  });

  test("shares stock between colours in cart order", () => {
    const view = priceCart(
      [line({ quantity: 2 }), line({ color: "White", quantity: 2 })],
      catalog(product()),
    );
    assert.deepEqual(
      view.items.map((item) => item.quantity),
      [2, 1],
    );
    assert.equal(view.subtotal, 5400);
  });

  test("reports each line's limit net of other lines", () => {
    const view = priceCart(
      [line(), line({ color: "White" })],
      catalog(product()),
    );
    assert.deepEqual(
      view.items.map((item) => item.limit),
      [2, 2],
    );
  });

  test("counts lines that no longer exist", () => {
    const view = priceCart([line({ code: "GONE" })], catalog(product()));
    assert.equal(view.removedCount, 1);
    assert.deepEqual(view.items, []);
    assert.equal(view.subtotal, 0);
  });
});

describe("cartStockNote", () => {
  const noteFor = (lines: CartLine[], stock: number) => {
    const view = priceCart(
      lines,
      catalog(product({ stock: new Map([["M", stock]]) })),
    );
    return cartStockNote(view.items[0]);
  };

  test("says nothing when there is plenty of stock", () => {
    assert.equal(noteFor([line()], 6), undefined);
  });

  test("warns about low stock at the shared threshold", () => {
    assert.equal(noteFor([line()], 5), "Low stock: only 5 left");
  });

  test("says when every remaining unit is in the bag", () => {
    assert.equal(
      noteFor([line({ quantity: 3 })], 3),
      "All 3 left are in your bag",
    );
  });

  test("words the last unit naturally", () => {
    assert.equal(noteFor([line()], 1), "The last one is in your bag");
  });

  test("explains a lowered quantity first", () => {
    assert.equal(
      noteFor([line({ quantity: 9 })], 3),
      "Only 3 left, so we lowered your quantity",
    );
  });

  test("leaves sold-out lines to their own treatment", () => {
    assert.equal(noteFor([line()], 0), undefined);
  });
});
