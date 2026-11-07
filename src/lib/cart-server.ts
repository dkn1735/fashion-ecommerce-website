import "server-only";

import { eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { carts, products as productsTable } from "@/db/schema";
import type { CartLine, CartProduct } from "@/lib/cart";

/*
 * Each user's cart lives in the database, so it follows the account rather
 * than the browser. Pass an id from `requireUser()`, never one from the client.
 */

export async function readCart(userId: string): Promise<CartLine[]> {
  const [cart] = await db
    .select({ lines: carts.lines })
    .from(carts)
    .where(eq(carts.userId, userId));
  return cart?.lines ?? [];
}

export async function writeCart(userId: string, lines: CartLine[]) {
  if (lines.length === 0) {
    await db.delete(carts).where(eq(carts.userId, userId));
    return;
  }

  await db
    .insert(carts)
    .values({ userId, lines })
    .onConflictDoUpdate({
      target: carts.userId,
      set: { lines, updatedAt: new Date() },
    });
}

/**
 * Current price, colours and per-size stock for the given product codes.
 * Deliberately not wrapped in `cache()` and not built on `getProducts()`:
 * stock checks must see the database, not an earlier read.
 */
export async function getCartProducts(
  codes: string[],
): Promise<Map<string, CartProduct>> {
  if (codes.length === 0) return new Map();

  const rows = await db.query.products.findMany({
    where: inArray(productsTable.code, codes),
    with: { stock: { columns: { size: true, quantity: true } } },
  });

  return new Map(
    rows.map((row) => [
      row.code,
      {
        code: row.code,
        slug: row.slug,
        name: row.name,
        price: row.priceCents,
        compareAt: row.compareAtCents ?? undefined,
        image: { src: row.imageUrl, alt: row.imageAlt },
        colors: row.colors.map((swatch) => swatch.name),
        stock: new Map(row.stock.map((item) => [item.size, item.quantity])),
      },
    ]),
  );
}
