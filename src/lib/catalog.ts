/**
 * Product queries. Server-only: reads PostgreSQL through Drizzle and maps rows
 * to the storefront `Product` shape. Wrapped in React `cache()` so every
 * component in one render shares a single query.
 */

import "server-only";

import { cache } from "react";
import { asc, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { products as productsTable, productStock } from "@/db/schema";
import type { Product } from "@/lib/types";

const findProducts = (where?: ReturnType<typeof eq>) =>
  db.query.products.findMany({
    where,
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
