import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  MAX_STOCK_QUANTITY,
  parseQuantity,
  parseStockUpdate,
  readStockForm,
  stockToFormValues,
  withConflicts,
  type StockFormValues,
} from "./stock-input";

const rows = [
  { size: "S", quantity: 4 },
  { size: "M", quantity: 0 },
  { size: "One size", quantity: 12 },
];
const sizes = rows.map((row) => row.size);

/** The form as rendered, with some quantities typed over. */
const submitted = (typed: Record<number, string> = {}): StockFormValues => {
  const values = stockToFormValues(rows);
  for (const [i, value] of Object.entries(typed)) {
    values[`quantity.${i}`] = value;
  }
  return values;
};

describe("parseQuantity", () => {
  test("accepts whole numbers from 0 to the maximum", () => {
    assert.deepEqual(parseQuantity("0"), { value: 0 });
    assert.deepEqual(parseQuantity(" 7 "), { value: 7 });
    assert.deepEqual(parseQuantity(String(MAX_STOCK_QUANTITY)), {
      value: MAX_STOCK_QUANTITY,
    });
  });

  test("requires a value", () => {
    assert.match(errorOf(parseQuantity("")), /0 means sold out/);
    assert.match(errorOf(parseQuantity("   ")), /0 means sold out/);
    assert.match(errorOf(parseQuantity(undefined)), /0 means sold out/);
  });

  test("rejects anything but a whole number in range", () => {
    for (const raw of ["-1", "2.5", "1e3", "+3", "ten", "0x10", "10000"]) {
      assert.match(
        errorOf(parseQuantity(raw)),
        /whole number from 0 to 9,999/,
        raw,
      );
    }
  });
});

function errorOf(result: ReturnType<typeof parseQuantity>) {
  assert.ok("error" in result, "expected an error");
  return result.error;
}

describe("parseStockUpdate", () => {
  test("returns only the sizes that change, with what the form showed", () => {
    const result = parseStockUpdate(submitted({ 0: "9", 2: "12" }), sizes);
    assert.deepEqual(result, {
      ok: true,
      changes: [{ size: "S", expected: 4, quantity: 9 }],
    });
  });

  test("an untouched form has nothing to save", () => {
    assert.deepEqual(parseStockUpdate(submitted(), sizes), {
      ok: true,
      changes: [],
    });
  });

  test("reports every invalid size at once", () => {
    const result = parseStockUpdate(submitted({ 0: "", 1: "-2" }), sizes);
    assert.equal(result.ok, false);
    assert.deepEqual(Object.keys(!result.ok ? result.errors : {}), [
      "quantity.0",
      "quantity.1",
    ]);
  });

  test("a tampered or missing expected value can never match", () => {
    for (const expected of ["", "abc", "-1", "4.0"]) {
      const values = submitted({ 0: "4" });
      values["expected.0"] = expected;
      const result = parseStockUpdate(values, sizes);
      assert.deepEqual(
        result,
        { ok: true, changes: [{ size: "S", expected: null, quantity: 4 }] },
        expected,
      );
    }
  });

  test("refuses a form rendered for different sizes", () => {
    const values = submitted({ 0: "5" });
    for (const other of [
      ["S", "M"],
      ["M", "S", "One size"],
      [...sizes, "XL"],
    ]) {
      const result = parseStockUpdate(values, other);
      assert.equal(result.ok, false);
      assert.match(!result.ok ? result.message : "", /Reload/);
    }
  });

  test("the size list has no line breaks for browsers to rewrite", () => {
    // Browsers submit line breaks as CRLF, so an encoding containing one would
    // never match after a real form post.
    const encoded = submitted().sizes;
    assert.doesNotMatch(encoded, /[\r\n]/);
    assert.equal(encoded.replace(/\n/g, "\r\n"), encoded);
    assert.equal(parseStockUpdate(submitted(), ["S\nM", "L"]).ok, false);
  });
});

describe("readStockForm", () => {
  test("reads one quantity and expected value per size and ignores the rest", () => {
    const form = new FormData();
    form.set("sizes", "S\nM");
    form.set("quantity.0", "3");
    form.set("expected.0", "4");
    form.set("quantity.1", "0");
    form.set("expected.1", "0");
    form.set("quantity.2", "99");
    form.set("price", "1");
    assert.deepEqual(readStockForm(form, 2), {
      sizes: "S\nM",
      "quantity.0": "3",
      "expected.0": "4",
      "quantity.1": "0",
      "expected.1": "0",
    });
  });

  test("treats missing fields and files as blank", () => {
    const form = new FormData();
    form.set("quantity.0", new Blob(["5"]));
    assert.deepEqual(readStockForm(form, 1), {
      sizes: "",
      "quantity.0": "",
      "expected.0": "",
    });
  });

  test("round-trips the stored rows", () => {
    const form = new FormData();
    for (const [name, value] of Object.entries(stockToFormValues(rows))) {
      form.set(name, value);
    }
    assert.deepEqual(readStockForm(form, rows.length), stockToFormValues(rows));
  });
});

describe("withConflicts", () => {
  test("keeps what was typed, refreshes expected and flags changed sizes", () => {
    const values = submitted({ 0: "9", 1: "3" });
    const current = [
      { size: "S", quantity: 2 },
      { size: "M", quantity: 0 },
      { size: "One size", quantity: 11 },
    ];
    const result = withConflicts(values, current, ["S"]);

    assert.equal(result.values["quantity.0"], "9");
    assert.equal(result.values["quantity.1"], "3");
    assert.equal(result.values["expected.0"], "2");
    assert.deepEqual(Object.keys(result.errors), ["quantity.0"]);
    assert.match(result.errors["quantity.0"], /^Now 2:/);

    // "One size" wasn't touched, so it shows the stored value rather than
    // the stale 12 the form was rendered with.
    assert.equal(result.values["quantity.2"], "11");
    assert.equal(result.values["expected.2"], "11");

    // Saving again applies only what the admin typed, against stored values.
    assert.deepEqual(parseStockUpdate(result.values, sizes), {
      ok: true,
      changes: [
        { size: "S", expected: 2, quantity: 9 },
        { size: "M", expected: 0, quantity: 3 },
      ],
    });
  });
});
