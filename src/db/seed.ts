/**
 * Resets products, categories and stock to the sample catalogue.
 * Idempotent: `npm run db:seed` can be run any number of times.
 */

import { loadEnvConfig } from "@next/env";
import { sql } from "drizzle-orm";

import { createDb } from "./client";
import { categories, products, productStock } from "./schema";
import {
  bestSellerIds,
  seedCategories,
  seedProducts,
  type SeedProduct,
} from "./seed-data";

loadEnvConfig(process.cwd());

/** Fixed reference time so seeded `created_at` values are reproducible. */
const SEEDED_AT = Date.UTC(2026, 9, 1);
const DAY = 24 * 60 * 60 * 1000;

/**
 * Spread a product's total units over its in-stock sizes, middle sizes first
 * (so a single remaining unit lands on an M, not an XS). Sold-out sizes get 0.
 */
function stockRows(product: SeedProduct) {
  const soldOut = new Set(product.soldOutSizes ?? []);
  const available = product.sizes.filter((size) => !soldOut.has(size));
  const middle = (available.length - 1) / 2;
  const byPriority = [...available].sort(
    (a, b) =>
      Math.abs(available.indexOf(a) - middle) -
        Math.abs(available.indexOf(b) - middle) ||
      available.indexOf(a) - available.indexOf(b),
  );

  const quantities = new Map<string, number>();
  const base = Math.floor(product.stock / Math.max(available.length, 1));
  let remainder = product.stock - base * available.length;
  for (const size of byPriority) {
    quantities.set(size, base + (remainder-- > 0 ? 1 : 0));
  }

  return product.sizes.map((size, position) => ({
    size,
    position,
    quantity: quantities.get(size) ?? 0,
  }));
}

async function main() {
  const { db, pool } = createDb();

  try {
    await db.transaction(async (tx) => {
      await tx.execute(
        sql`TRUNCATE ${productStock}, ${products}, ${categories} RESTART IDENTITY CASCADE`,
      );

      const insertedCategories = await tx
        .insert(categories)
        .values(seedCategories)
        .returning({ id: categories.id, name: categories.name });
      const categoryId = new Map(insertedCategories.map((c) => [c.name, c.id]));

      const insertedProducts = await tx
        .insert(products)
        .values(
          seedProducts.map((product, index) => {
            const id = categoryId.get(product.category);
            if (id === undefined) {
              throw new Error(`Unknown category "${product.category}"`);
            }
            const rank = bestSellerIds.indexOf(product.id);
            return {
              code: product.id.toUpperCase(),
              slug: product.slug,
              name: product.name,
              description: product.description,
              material: product.material,
              categoryId: id,
              department: product.department,
              priceCents: product.price,
              compareAtCents: product.compareAt ?? null,
              badge:
                product.badge === "New"
                  ? ("new" as const)
                  : product.badge === "Bestseller"
                    ? ("bestseller" as const)
                    : null,
              bestSellerRank: rank === -1 ? null : rank + 1,
              colors: product.colors,
              imageUrl: product.image.src,
              imageAlt: product.image.alt,
              // The sample list is newest first: one day apart, going back.
              createdAt: new Date(SEEDED_AT - index * DAY),
            };
          }),
        )
        .returning({ id: products.id, slug: products.slug });
      const productId = new Map(insertedProducts.map((p) => [p.slug, p.id]));

      await tx.insert(productStock).values(
        seedProducts.flatMap((product) =>
          stockRows(product).map((row) => ({
            ...row,
            productId: productId.get(product.slug)!,
          })),
        ),
      );
    });

    console.log(
      `Seeded ${seedCategories.length} categories and ${seedProducts.length} products.`,
    );
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
