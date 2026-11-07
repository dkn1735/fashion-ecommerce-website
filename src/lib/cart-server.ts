import "server-only";

import { inArray } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/db";
import { products as productsTable } from "@/db/schema";
import {
  CART_COOKIE,
  parseCart,
  serializeCart,
  type CartLine,
  type CartProduct,
} from "@/lib/cart";

const THIRTY_DAYS = 60 * 60 * 24 * 30;

export async function readCart() {
  return parseCart((await cookies()).get(CART_COOKIE)?.value);
}

/** Only works in a Server Action or route handler, not while rendering. */
export async function writeCart(lines: CartLine[]) {
  const store = await cookies();
  if (lines.length === 0) {
    store.delete(CART_COOKIE);
    return;
  }

  store.set(CART_COOKIE, serializeCart(lines), {
    // Readable in the browser so the static header can show the count. It
    // holds no secrets, and the server re-validates everything in it.
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS,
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
