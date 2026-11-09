import "server-only";

import { and, asc, eq, inArray, sql } from "drizzle-orm";

import { db } from "@/db";
import { orderItems, orders, products, productStock } from "@/db/schema";
import type { StockChange, StockRow } from "@/lib/admin/stock-input";
import { stockKey } from "@/lib/checkout";
import { ACTIVE_ORDER_STATUSES } from "@/lib/order-status";
import { requireAdmin } from "@/lib/session";

/*
 * Admin stock reads and writes. `product_stock.quantity` is units available to
 * sell: checkout takes units out when it reserves them and puts them back if
 * the order is never paid. Every export checks the admin role itself, as in
 * `products.ts`.
 */

/** A product's stock rows, in size display order. */
const stockRows = () => ({
  columns: { size: true, quantity: true } as const,
  orderBy: [asc(productStock.position)],
});

/**
 * Every product (drafts too) with its stock per size, plus the units per size
 * that unpaid checkouts are holding. Those are already taken off `quantity`.
 */
export async function getAdminStock() {
  await requireAdmin();
  const [rows, held] = await Promise.all([
    db.query.products.findMany({
      columns: {
        id: true,
        code: true,
        name: true,
        status: true,
        imageUrl: true,
      },
      with: { stock: stockRows() },
      orderBy: [asc(products.name), asc(products.id)],
    }),
    db
      .select({
        code: orderItems.productCode,
        size: orderItems.size,
        units: sql<number>`sum(${orderItems.quantity})::int`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(inArray(orders.status, [...ACTIVE_ORDER_STATUSES]))
      .groupBy(orderItems.productCode, orderItems.size),
  ]);

  const heldBy = new Map(
    held.map((row) => [stockKey(row.code, row.size), row.units]),
  );
  return rows.map((product) => ({
    ...product,
    stock: product.stock.map((row) => ({
      ...row,
      held: heldBy.get(stockKey(product.code, row.size)) ?? 0,
    })),
  }));
}

export type AdminStockProduct = Awaited<
  ReturnType<typeof getAdminStock>
>[number];

/** A product's stock rows in size order, or `undefined` if it doesn't exist. */
export async function getProductStock(
  productId: number,
): Promise<StockRow[] | undefined> {
  await requireAdmin();
  if (!Number.isSafeInteger(productId) || productId < 1) return undefined;
  const product = await db.query.products.findFirst({
    where: eq(products.id, productId),
    columns: { id: true },
    with: { stock: stockRows() },
  });
  return product?.stock;
}

export type StockWriteResult =
  { ok: true } | { ok: false; conflicts: string[]; current: StockRow[] };

class StockConflict extends Error {
  constructor(readonly sizes: string[]) {
    super("Stock changed since the form was shown.");
  }
}

/**
 * Sets each size to its new quantity, but only where the database still holds
 * the quantity the admin saw. A checkout that reserved or released units in
 * between has changed it, so that size is refused rather than overwritten.
 * All or nothing: any refused size rolls the whole save back.
 */
export async function updateStock(
  productId: number,
  changes: StockChange[],
): Promise<StockWriteResult> {
  await requireAdmin();
  try {
    await db.transaction(async (tx) => {
      const conflicts: string[] = [];
      // Same lock order as checkout's `stockDemand()`, so they can't deadlock.
      const ordered = [...changes].sort((a, b) => a.size.localeCompare(b.size));
      for (const change of ordered) {
        if (change.expected === null) {
          conflicts.push(change.size);
          continue;
        }
        const updated = await tx
          .update(productStock)
          .set({ quantity: change.quantity })
          .where(
            and(
              eq(productStock.productId, productId),
              eq(productStock.size, change.size),
              eq(productStock.quantity, change.expected),
            ),
          )
          .returning({ size: productStock.size });
        if (updated.length === 0) conflicts.push(change.size);
      }
      if (conflicts.length > 0) throw new StockConflict(conflicts);
    });
    return { ok: true };
  } catch (error) {
    if (!(error instanceof StockConflict)) throw error;
    // Read after the rollback, outside the transaction.
    const current = (await getProductStock(productId)) ?? [];
    return { ok: false, conflicts: error.sizes, current };
  }
}
