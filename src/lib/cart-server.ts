import "server-only";

import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import {
  carts,
  orderItems,
  orders,
  products as productsTable,
} from "@/db/schema";
import type { CartLine, CartProduct } from "@/lib/cart";
import { stockKey, subtractOrderFromCart } from "@/lib/checkout";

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

/** Only for Server Actions and route handlers, because of `revalidatePath()`. */
export async function writeCart(userId: string, lines: CartLine[]) {
  if (lines.length === 0) {
    await db.delete(carts).where(eq(carts.userId, userId));
  } else {
    await db
      .insert(carts)
      .values({ userId, lines })
      .onConflictDoUpdate({
        target: carts.userId,
        set: { lines, updatedAt: new Date() },
      });
  }

  // Unlike a cookie change, a database write doesn't refresh the page by itself.
  revalidatePath("/cart");
}

/**
 * Takes a paid or processing order's lines out of its shopper's bag, once
 * (`cart_cleared_at`). Marking the order and writing the bag happen in one
 * transaction, so if the write fails the order stays unmarked and the next
 * attempt clears it. Returns true when this call changed the bag.
 *
 * It doesn't call `revalidatePath()`, so the confirmation page can call it
 * while rendering. Server Actions and route handlers should revalidate
 * `/cart` themselves when it returns true.
 */
export async function removeOrderFromCart(userId: string, orderId: string) {
  return db.transaction(async (tx) => {
    const claimed = await tx
      .update(orders)
      .set({ cartClearedAt: new Date() })
      .where(
        and(
          eq(orders.id, orderId),
          eq(orders.userId, userId),
          isNull(orders.cartClearedAt),
          inArray(orders.status, ["paid", "processing"]),
        ),
      )
      .returning({ id: orders.id });
    if (claimed.length === 0) return false;

    const items = await tx
      .select({
        code: orderItems.productCode,
        size: orderItems.size,
        color: orderItems.color,
        quantity: orderItems.quantity,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    const [cart] = await tx
      .select({ lines: carts.lines })
      .from(carts)
      .where(eq(carts.userId, userId))
      .for("update");
    const lines = subtractOrderFromCart(cart?.lines ?? [], items);

    if (lines.length === 0) {
      await tx.delete(carts).where(eq(carts.userId, userId));
    } else {
      await tx
        .update(carts)
        .set({ lines, updatedAt: new Date() })
        .where(eq(carts.userId, userId));
    }
    return true;
  });
}

/**
 * Units of each product and size held by this shopper's own unpaid checkout.
 * `product_stock` has already had them taken off, but they're the shopper's:
 * starting checkout again releases them first (`supersedePendingOrder()`).
 */
async function getOwnHeldStock(userId: string, codes: string[]) {
  const rows = await db
    .select({
      code: orderItems.productCode,
      size: orderItems.size,
      units: sql<number>`sum(${orderItems.quantity})::int`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(
      and(
        eq(orders.userId, userId),
        eq(orders.status, "pending"),
        inArray(orderItems.productCode, codes),
      ),
    )
    .groupBy(orderItems.productCode, orderItems.size);
  return new Map(rows.map((row) => [stockKey(row.code, row.size), row.units]));
}

/**
 * Current price, colours and per-size stock for the given product codes, as
 * this shopper sees it: units held by their own unpaid checkout count as
 * available to them, so backing out of Stripe without cancelling doesn't make
 * their bag look sold out or let a cart action lower their quantities.
 *
 * Deliberately not wrapped in `cache()` and not built on `getProducts()`:
 * stock checks must see the database, not an earlier read. Draft products are
 * left out, so cart rules treat them like removed ones: they can't be added,
 * `reconcileCart()` drops them and checkout can't include them.
 */
export async function getCartProducts(
  userId: string,
  codes: string[],
): Promise<Map<string, CartProduct>> {
  if (codes.length === 0) return new Map();

  const [rows, held] = await Promise.all([
    db.query.products.findMany({
      where: and(
        inArray(productsTable.code, codes),
        eq(productsTable.status, "active"),
      ),
      with: { stock: { columns: { size: true, quantity: true } } },
    }),
    getOwnHeldStock(userId, codes),
  ]);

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
        stock: new Map(
          row.stock.map((item) => [
            item.size,
            item.quantity + (held.get(stockKey(row.code, item.size)) ?? 0),
          ]),
        ),
      },
    ]),
  );
}
