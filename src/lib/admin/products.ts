import "server-only";

import { asc, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { categories, products, productStock } from "@/db/schema";
import type {
  NewProduct,
  ProductDetails,
  ProductFieldErrors,
} from "@/lib/admin/product-input";
import { requireAdmin } from "@/lib/session";

/*
 * Admin product reads and writes. Unlike `src/lib/catalog.ts` these see draft
 * products too, so every export checks the admin role itself: the pages and
 * actions check it first, and this is the second line of defence should one
 * of these ever be imported somewhere it shouldn't be. `requireAdmin()` is
 * cached per request, so the repeat check costs nothing.
 *
 * Writes take values already validated by `product-input.ts`.
 */

const listColumns = {
  id: true,
  code: true,
  slug: true,
  name: true,
  status: true,
  department: true,
  priceCents: true,
  compareAtCents: true,
  imageUrl: true,
  updatedAt: true,
} as const;

/** Every product, drafts included, newest first. */
export async function getAdminProducts() {
  await requireAdmin();
  const rows = await db.query.products.findMany({
    columns: listColumns,
    with: {
      category: { columns: { name: true } },
      stock: { columns: { quantity: true } },
    },
    orderBy: [desc(products.createdAt), asc(products.id)],
  });
  return rows.map(({ stock, ...row }) => ({
    ...row,
    stock: stock.reduce((total, item) => total + item.quantity, 0),
    sizeCount: stock.length,
  }));
}

export type AdminProductRow = Awaited<
  ReturnType<typeof getAdminProducts>
>[number];

export async function getAdminProduct(id: number) {
  await requireAdmin();
  if (!Number.isSafeInteger(id) || id < 1) return undefined;
  return db.query.products.findFirst({
    where: eq(products.id, id),
    with: {
      category: { columns: { name: true } },
      stock: {
        columns: { size: true, quantity: true },
        orderBy: [asc(productStock.position)],
      },
    },
  });
}

/** All categories for the form's select, including ones with no products. */
export async function getCategoryOptions() {
  await requireAdmin();
  return db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .orderBy(asc(categories.name));
}

/* ------------------------------------------------------------------ */
/* Writes                                                              */
/* ------------------------------------------------------------------ */

export type ProductWriteResult =
  | { ok: true; id: number }
  | { ok: false; errors: ProductFieldErrors; message?: string };

/** The Postgres error behind a Drizzle query error, if there is one. */
function postgresError(error: unknown) {
  for (let e = error; e instanceof Error; e = e.cause) {
    if ("code" in e && typeof e.code === "string") {
      return e as Error & { code: string; constraint?: string };
    }
  }
  return undefined;
}

/**
 * Turns the constraint violations a valid form can still hit (a taken code or
 * slug, a category deleted meanwhile) into field messages. Anything else is a
 * real failure and is rethrown.
 */
function toFieldErrors(error: unknown): ProductWriteResult {
  const pg = postgresError(error);
  switch (pg?.constraint) {
    case "products_code_unique":
      return { ok: false, errors: { code: "Another product uses this code." } };
    case "products_slug_unique":
      return { ok: false, errors: { slug: "Another product uses this slug." } };
    case "products_category_id_categories_id_fk":
      return {
        ok: false,
        errors: { categoryId: "That category no longer exists." },
      };
  }
  throw error;
}

/** Inserts the product and one stock row per size, all or nothing. */
export async function insertProduct(
  input: NewProduct,
): Promise<ProductWriteResult> {
  await requireAdmin();
  const { sizes, initialQuantity, ...details } = input;
  try {
    const id = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(products)
        .values(details)
        .returning({ id: products.id });
      await tx.insert(productStock).values(
        sizes.map((size, position) => ({
          productId: created.id,
          size,
          position,
          quantity: initialQuantity,
        })),
      );
      return created.id;
    });
    return { ok: true, id };
  } catch (error) {
    return toFieldErrors(error);
  }
}

/**
 * Updates the editable details. The code and sizes never change here: carts
 * and order history refer to the code, and stock is managed per size.
 */
export async function updateProduct(
  id: number,
  details: ProductDetails,
): Promise<ProductWriteResult> {
  await requireAdmin();
  try {
    const [updated] = await db
      .update(products)
      .set(details)
      .where(eq(products.id, id))
      .returning({ id: products.id });
    if (!updated) {
      return {
        ok: false,
        errors: {},
        message: "This product no longer exists.",
      };
    }
    return { ok: true, id: updated.id };
  } catch (error) {
    return toFieldErrors(error);
  }
}
