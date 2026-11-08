"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  parseNewProduct,
  parseProductDetails,
  readProductForm,
  type ProductFieldErrors,
  type ProductFormValues,
} from "@/lib/admin/product-input";
import { insertProduct, updateProduct } from "@/lib/admin/products";
import { requireAdmin } from "@/lib/session";

/*
 * Server Actions are public POST endpoints, so each one checks the admin role
 * before reading anything, and every field is validated here on the server by
 * `product-input.ts`. Browser validation is only a convenience.
 */

export type ProductFormState =
  | { status: "idle" }
  | {
      status: "error" | "saved";
      message: string;
      errors: ProductFieldErrors;
      /** What was submitted, so the form shows it again as typed. */
      values: ProductFormValues;
      /** Changes per submission, so the form remounts with `values`. */
      submission: number;
    };

const INVALID = "Check the highlighted fields.";

/**
 * Homepage rails, listings, search and product pages are all built from the
 * product table, so a change refreshes the whole storefront.
 */
function revalidateStorefront() {
  revalidatePath("/", "layout");
}

const failed = (
  values: ProductFormValues,
  errors: ProductFieldErrors,
  message = INVALID,
): ProductFormState => ({
  status: "error",
  message,
  errors,
  values,
  submission: Date.now(),
});

export async function createProduct(
  _previous: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  await requireAdmin();

  const values = readProductForm(formData);
  const parsed = parseNewProduct(values);
  if (!parsed.ok) return failed(values, parsed.errors);

  const result = await insertProduct(parsed.value);
  if (!result.ok) return failed(values, result.errors, result.message);

  revalidateStorefront();
  redirect(`/admin/products/${result.id}?created=1`);
}

export async function editProduct(
  productId: number,
  _previous: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  await requireAdmin();

  // Bound from the page, but still client-supplied: check it.
  if (!Number.isSafeInteger(productId) || productId < 1) {
    return failed({}, {}, "This product no longer exists.");
  }

  const values = readProductForm(formData);
  const parsed = parseProductDetails(values);
  if (!parsed.ok) return failed(values, parsed.errors);

  const result = await updateProduct(productId, parsed.value);
  if (!result.ok) return failed(values, result.errors, result.message);

  revalidateStorefront();
  return {
    status: "saved",
    message: "Changes saved.",
    errors: {},
    values,
    submission: Date.now(),
  };
}
