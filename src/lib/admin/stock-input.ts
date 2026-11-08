/*
 * Validation for the admin stock form. Pure, so the rules are tested without a
 * database. The action validates every submission here; browser validation is
 * off (`noValidate`).
 *
 * The form sends, per size (by its index in the product's size order):
 *   - `quantity.<i>`: the units the admin wants available to sell, and
 *   - `expected.<i>`: the units the form showed when it was rendered.
 * The write only applies where the database still holds `expected`, so a
 * checkout reserving or releasing units meanwhile is never overwritten.
 * `sizes` is the size list the form was rendered with, to catch a form that
 * no longer matches the product.
 */

import { MAX_INITIAL_QUANTITY } from "./product-input";

export const MAX_STOCK_QUANTITY = MAX_INITIAL_QUANTITY;

export const SIZES_FIELD = "sizes";
export const quantityField = (index: number) => `quantity.${index}`;
export const expectedField = (index: number) => `expected.${index}`;

/** Raw form values by field name, as submitted. */
export type StockFormValues = Record<string, string>;
/** Messages by field name (`quantity.<i>`). */
export type StockFieldErrors = Record<string, string>;

export type StockRow = { size: string; quantity: number };

export type StockChange = {
  size: string;
  /** What the admin saw. `null` when it didn't arrive intact: never matches. */
  expected: number | null;
  quantity: number;
};

export type StockParseResult =
  | { ok: true; changes: StockChange[] }
  | { ok: false; errors: StockFieldErrors; message: string };

type FormLike = { get(name: string): unknown };

const text = (value: unknown) => (typeof value === "string" ? value : "");

/**
 * The size list as one field value. JSON, not lines: browsers turn line breaks
 * in submitted values into CRLF, so a newline-joined list never matches.
 */
export const encodeSizes = (sizes: readonly string[]) => JSON.stringify(sizes);

/** Reads the fields for a product with `sizeCount` sizes. Anything else is ignored. */
export function readStockForm(
  form: FormLike,
  sizeCount: number,
): StockFormValues {
  const values: StockFormValues = {
    [SIZES_FIELD]: text(form.get(SIZES_FIELD)),
  };
  for (let i = 0; i < sizeCount; i++) {
    values[quantityField(i)] = text(form.get(quantityField(i)));
    values[expectedField(i)] = text(form.get(expectedField(i)));
  }
  return values;
}

/** The values a form shows for stored rows. */
export function stockToFormValues(rows: StockRow[]): StockFormValues {
  const values: StockFormValues = {
    [SIZES_FIELD]: encodeSizes(rows.map((row) => row.size)),
  };
  rows.forEach((row, i) => {
    values[quantityField(i)] = String(row.quantity);
    values[expectedField(i)] = String(row.quantity);
  });
  return values;
}

const QUANTITY_MESSAGE = `Use a whole number from 0 to ${MAX_STOCK_QUANTITY.toLocaleString("en-US")}.`;

/** A whole number of units, 0 to the maximum. */
export function parseQuantity(
  raw: string | undefined,
): { value: number } | { error: string } {
  const value = (raw ?? "").trim();
  if (!value) return { error: "Enter a number. 0 means sold out." };
  if (!/^\d{1,6}$/.test(value)) return { error: QUANTITY_MESSAGE };
  const number = Number(value);
  return number > MAX_STOCK_QUANTITY
    ? { error: QUANTITY_MESSAGE }
    : { value: number };
}

function parseExpected(raw: string | undefined): number | null {
  const value = (raw ?? "").trim();
  return /^\d{1,9}$/.test(value) ? Number(value) : null;
}

/**
 * Validates a submission against the product's sizes (from the database, in
 * display order) and returns only the sizes that change. Every invalid size is
 * reported at once.
 */
export function parseStockUpdate(
  values: StockFormValues,
  sizes: readonly string[],
): StockParseResult {
  if (values[SIZES_FIELD] !== encodeSizes(sizes)) {
    return {
      ok: false,
      errors: {},
      message: "This product's sizes don't match the form. Reload the page.",
    };
  }

  const errors: StockFieldErrors = {};
  const changes: StockChange[] = [];
  sizes.forEach((size, i) => {
    const parsed = parseQuantity(values[quantityField(i)]);
    if ("error" in parsed) {
      errors[quantityField(i)] = parsed.error;
      return;
    }
    const expected = parseExpected(values[expectedField(i)]);
    if (expected !== parsed.value) {
      changes.push({ size, expected, quantity: parsed.value });
    }
  });

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, message: "Check the highlighted sizes." };
  }
  return { ok: true, changes };
}

/**
 * After a refused save: keeps what the admin typed, moves `expected` to the
 * stored values so the next save applies against them, and flags each size
 * that changed underneath the form. Sizes the admin left alone show the stored
 * value, so saving again can't write back a number they never chose.
 */
export function withConflicts(
  values: StockFormValues,
  current: StockRow[],
  conflicts: readonly string[],
): { values: StockFormValues; errors: StockFieldErrors } {
  const next = { ...values };
  const errors: StockFieldErrors = {};
  current.forEach((row, i) => {
    const typed = (values[quantityField(i)] ?? "").trim();
    if (typed === (values[expectedField(i)] ?? "").trim()) {
      next[quantityField(i)] = String(row.quantity);
    }
    next[expectedField(i)] = String(row.quantity);
    if (conflicts.includes(row.size)) {
      errors[quantityField(i)] =
        `Now ${row.quantity}: it changed while you were editing. Check it and save again.`;
    }
  });
  return { values: next, errors };
}
