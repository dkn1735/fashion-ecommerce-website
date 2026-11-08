/**
 * Product queries. Server-only: reads PostgreSQL through Drizzle and maps rows
 * to the storefront `Product` shape. Wrapped in React `cache()` so every
 * component in one render shares a single query.
 */

import "server-only";

import { cache } from "react";
import { and, asc, desc, eq, exists, type SQL } from "drizzle-orm";

import { db } from "@/db";
import {
  categories as categoriesTable,
  products as productsTable,
  productStock,
} from "@/db/schema";
import { getStockState, type Category, type Product } from "@/lib/types";

/** The storefront only ever sees active products; drafts stay in the admin. */
const isActive = eq(productsTable.status, "active");

const findProducts = (where?: SQL) =>
  db.query.products.findMany({
    where: where ? and(isActive, where) : isActive,
    with: {
      category: { columns: { slug: true, name: true } },
      stock: {
        columns: { size: true, quantity: true },
        orderBy: [asc(productStock.position)],
      },
    },
    orderBy: [desc(productsTable.createdAt), asc(productsTable.id)],
  });

type ProductRow = Awaited<ReturnType<typeof findProducts>>[number];

const BADGES = { new: "New", bestseller: "Bestseller" } as const;

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    code: row.code,
    slug: row.slug,
    name: row.name,
    category: row.category,
    department: row.department,
    price: row.priceCents,
    compareAt: row.compareAtCents ?? undefined,
    badge: row.badge ? BADGES[row.badge] : undefined,
    bestSellerRank: row.bestSellerRank ?? undefined,
    colors: row.colors,
    sizes: row.stock.map((item) => item.size),
    soldOutSizes: row.stock
      .filter((item) => item.quantity <= 0)
      .map((item) => item.size),
    // Exact counts only where the page says "only N left".
    lowStockSizes: Object.fromEntries(
      row.stock
        .filter(
          (item) => getStockState({ stock: item.quantity }) === "low-stock",
        )
        .map((item) => [item.size, item.quantity]),
    ),
    stock: row.stock.reduce((total, item) => total + item.quantity, 0),
    description: row.description,
    material: row.material,
    image: { src: row.imageUrl, alt: row.imageAlt },
    createdAt: row.createdAt,
  };
}

/** Every product, newest first. */
export const getProducts = cache(async (): Promise<Product[]> => {
  return (await findProducts()).map(toProduct);
});

export const getProductBySlug = cache(
  async (slug: string): Promise<Product | undefined> => {
    const [row] = await findProducts(eq(productsTable.slug, slug));
    return row && toProduct(row);
  },
);

export async function getProductsBySlugs(slugs: string[]) {
  const all = await getProducts();
  return slugs
    .map((slug) => all.find((product) => product.slug === slug))
    .filter((product): product is Product => product !== undefined);
}

export async function getNewArrivals(limit = 12) {
  return (await getProducts()).slice(0, limit);
}

/** Ranked best sellers, top first. */
export async function getBestSellers(limit?: number) {
  const ranked = (await getProducts())
    .filter((product) => product.bestSellerRank !== undefined)
    .sort((a, b) => a.bestSellerRank! - b.bestSellerRank!);
  return limit === undefined ? ranked : ranked.slice(0, limit);
}

/** Categories that have at least one active product, A–Z. */
export const getCategories = cache(async (): Promise<Category[]> => {
  return db
    .select({ slug: categoriesTable.slug, name: categoriesTable.name })
    .from(categoriesTable)
    .where(
      exists(
        db
          .select({ id: productsTable.id })
          .from(productsTable)
          .where(
            and(isActive, eq(productsTable.categoryId, categoriesTable.id)),
          ),
      ),
    )
    .orderBy(asc(categoriesTable.name));
});
