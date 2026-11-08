"use server";

import { revalidatePath } from "next/cache";

import { getProductStock, updateStock } from "@/lib/admin/stock";
import {
  parseStockUpdate,
  readStockForm,
  withConflicts,
  type StockFieldErrors,
  type StockFormValues,
} from "@/lib/admin/stock-input";
import { requireAdmin } from "@/lib/session";

/*
 * Server Actions are public POST endpoints, so the action checks the admin
 * role before reading anything and validates every value with
 * `stock-input.ts`. The sizes come from the database, never the form.
 */

export type StockFormState =
  | { status: "idle" }
  | {
      status: "error" | "saved" | "unchanged";
      message: string;
      errors: StockFieldErrors;
      /** What the form shows next: as typed after an error. */
      values: StockFormValues;
      /** Changes per submission, so the form remounts with `values`. */
      submission: number;
    };

const GONE = "This product no longer exists.";

const answer = (
  status: "error" | "saved" | "unchanged",
  message: string,
  values: StockFormValues,
  errors: StockFieldErrors = {},
): StockFormState => ({
  status,
  message,
  errors,
  values,
  submission: Date.now(),
});

export async function updateProductStock(
  productId: number,
  _previous: StockFormState,
  formData: FormData,
): Promise<StockFormState> {
  await requireAdmin();

  // Bound from the page, but still client-supplied: getProductStock checks it.
  const stored = await getProductStock(productId);
  if (!stored) return answer("error", GONE, {});

  const values = readStockForm(formData, stored.length);
  const parsed = parseStockUpdate(
    values,
    stored.map((row) => row.size),
  );
  if (!parsed.ok) {
    return answer("error", parsed.message, values, parsed.errors);
  }
  if (parsed.changes.length === 0) {
    return answer("unchanged", "No changes to save.", values);
  }

  const result = await updateStock(productId, parsed.changes);
  if (!result.ok) {
    if (result.current.length === 0) return answer("error", GONE, {});
    const next = withConflicts(values, result.current, result.conflicts);
    return answer(
      "error",
      "Nothing was saved: stock changed while you were editing, from a checkout or another admin. Check the highlighted sizes and save again.",
      next.values,
      next.errors,
    );
  }

  // Product pages, listings and homepage rails all show availability.
  revalidatePath("/", "layout");
  return answer("saved", "Stock saved.", values);
}
